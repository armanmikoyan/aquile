import { globSync, readFileSync } from "node:fs";
import { posix as path } from "node:path";
import ts from "typescript";

const workspaces = new Map();
const files = new Set();
for (const manifest of globSync("{apps,packages}/*/package.json")) {
  const root = path.dirname(manifest);
  const { name, dependencies = {} } = JSON.parse(readFileSync(manifest, "utf8"));
  workspaces.set(name, { root, dependencies });
  const source = root.startsWith("apps/") ? root + "/src" : root;
  for (const file of globSync(source + "/**/*.{ts,tsx,mts,js,mjs}", { exclude: ["**/node_modules/**"] })) {
    files.add(file);
  }
}

const forbidden = {
  components: ["app"],
  ui: ["components", "app", "lib"],
  lib: ["components", "app", "ui"],
  hooks: ["components", "app", "ui", "lib"],
  motion: ["components", "app", "ui", "lib"],
};
const graph = new Map();
const errors = new Set();

function inspect(file, specifier, typesOnly) {
  const root = file.split("/").slice(0, 2).join("/");
  const owner = [...workspaces.values()].find((workspace) => workspace.root === root);
  const dependency = specifier.split("/").slice(0, 2).join("/");
  const target = workspaces.get(dependency);
  const fail = (reason) => errors.add(`${file} → ${specifier} (${reason})`);
  if (target) {
    if (target.root.startsWith("apps/")) fail("applications cannot be dependencies");
    else if (!Object.hasOwn(owner.dependencies, dependency)) fail("undeclared package dependency");
    return;
  }

  let dest;
  if (specifier.startsWith(".")) dest = path.join(path.dirname(file), specifier);
  else if (specifier.startsWith("@/")) dest = path.join(root, "src", specifier.slice(2));
  else if (specifier.startsWith("~/")) dest = path.join(root, specifier.slice(2));
  else return;

  if (!dest.startsWith(root + "/")) return fail("use a declared workspace package");
  if (root === "apps/lab") {
    const from = file.split("/")[3];
    const to = dest.split("/")[3];
    if (forbidden[from]?.includes(to)) fail(`${from} cannot depend on ${to}`);
  }

  if (root === "apps/engine") {
    const source = path.relative(root + "/src", file);
    const destination = path.relative(root + "/src", dest).replace(/\.[jt]s$/, "");
    const [layer, moduleName, ...parts] = destination.split("/");
    const isTest = source.endsWith(".test.ts");

    if (layer === "modules" && !source.startsWith(`modules/${moduleName}/`)) {
      const entry = parts.join("/");
      const isRouter = source === "app.ts" && entry === "router";
      const isDatabaseTest = source === "infra/database/postgres.test.ts";

      if (source.startsWith("infra/") && !isTest) {
        fail("infrastructure cannot depend on business modules");
      } else if (entry && entry !== "index" && !isRouter && !isDatabaseTest) {
        fail("use the module public interface");
      }
    }
  }
  if (typesOnly) return;
  const base = dest.replace(/\.js$/, "");
  const resolved = [dest, base + ".ts", base + ".tsx", base + "/index.ts", base + "/index.tsx"].find((f) =>
    files.has(f),
  );
  if (resolved) graph.get(file).push(resolved);
}

for (const file of files) {
  graph.set(file, []);
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest);
  function visit(node) {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) {
      const clause = node.importClause;
      const bindings = clause?.namedBindings ?? node.exportClause;
      const onlyTypes =
        node.isTypeOnly ||
        clause?.isTypeOnly ||
        (!clause?.name && bindings?.elements?.length && bindings.elements.every((item) => item.isTypeOnly));
      if (node.moduleSpecifier) inspect(file, node.moduleSpecifier.text, onlyTypes);
    } else if (ts.isImportTypeNode(node) && ts.isLiteralTypeNode(node.argument)) {
      inspect(file, node.argument.literal.text, true);
    } else if (
      ts.isCallExpression(node) &&
      (node.expression.kind === ts.SyntaxKind.ImportKeyword ||
        (ts.isIdentifier(node.expression) && node.expression.text === "require"))
    ) {
      const arg = node.arguments[0];
      if (arg && ts.isStringLiteralLike(arg)) inspect(file, arg.text, false);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}

// Type-only edges still obey the layer rules, but cannot cause initialization cycles.
const visited = new Set();
const stack = [];
function checkCycles(file) {
  const start = stack.indexOf(file);
  if (start !== -1) errors.add("Runtime cycle: " + [...stack.slice(start), file].join(" → "));
  if (visited.has(file)) return;
  visited.add(file);
  stack.push(file);
  for (const dependency of graph.get(file)) checkCycles(dependency);
  stack.pop();
}
for (const file of graph.keys()) checkCycles(file);
for (const error of errors) console.error(error);
if (errors.size) process.exitCode = 1;
