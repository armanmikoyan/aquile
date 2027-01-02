const localHosts = new Set(["localhost", "127.0.0.1", "[::1]", "host.docker.internal"]);

function getDatabaseProjectRef(database: URL) {
  // Pooled connections use a shared host and a username like postgres.<project-ref>.
  if (database.hostname.endsWith(".pooler.supabase.com")) {
    const [, projectRef] = decodeURIComponent(database.username).split(".");
    return projectRef;
  }

  return database.hostname.match(/^db\.([a-z0-9-]+)\.supabase\.co$/)?.[1];
}

/** Validate both endpoints before opening a pool, migrating or claiming jobs. */
export function assertDatabaseTarget(databaseUrl: string, authUrl: string, production: boolean) {
  const database = new URL(databaseUrl);
  const auth = new URL(authUrl);

  if (!production && localHosts.has(database.hostname) && localHosts.has(auth.hostname)) {
    return;
  }

  const authProjectRef = auth.hostname.match(/^([a-z0-9-]+)\.supabase\.co$/)?.[1];
  const databaseProjectRef = getDatabaseProjectRef(database);

  if (!authProjectRef || databaseProjectRef !== authProjectRef) {
    throw new Error("Database and Auth must target the same Supabase project.");
  }
}

export function generationConcurrency(): number {
  const slots = Number(process.env.GENERATION_CONCURRENCY ?? 3);

  if (!Number.isInteger(slots) || slots < 1 || slots > 32) {
    throw new Error("GENERATION_CONCURRENCY must be between 1 and 32");
  }

  return slots;
}

export function generationProvider(production: boolean) {
  const expectedProvider = production ? "runware" : "fake";
  const configuredProvider = process.env.GENERATION_PROVIDER;

  if (configuredProvider && configuredProvider !== expectedProvider) {
    throw new Error("GENERATION_PROVIDER conflicts with the deployment environment.");
  }

  return expectedProvider;
}

export function paymentEnvironment(production: boolean) {
  const expectedEnvironment = production ? "production" : "sandbox";
  const expectedKeyPrefix = production ? "pdl_live_" : "pdl_sdbx_";

  const configuredEnvironment = process.env.PADDLE_ENVIRONMENT;
  const apiKey = process.env.PADDLE_API_KEY;

  const environmentMismatch = configuredEnvironment && configuredEnvironment !== expectedEnvironment;
  const keyMismatch = apiKey && !apiKey.startsWith(expectedKeyPrefix);

  if (environmentMismatch || keyMismatch) {
    throw new Error("Paddle configuration conflicts with the deployment environment.");
  }

  return expectedEnvironment;
}

export function queueDriver() {
  const driver = process.env.GENERATION_QUEUE ?? "legacy";

  if (driver !== "legacy" && driver !== "pg-boss") {
    throw new Error("GENERATION_QUEUE must be legacy or pg-boss");
  }

  return driver;
}
