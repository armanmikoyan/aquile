"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { CopyIcon, CheckIcon } from "@phosphor-icons/react/ssr";
import { Button } from "@/ui/button";
import { Input } from "@/ui/input";
import { PageShell } from "@/ui/page-shell";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/ui/tabs";
import { Link } from "@/components/link";
import { useSessionUser, useLoginHref } from "@/components/auth/hooks";
import { clients, ClientLogo } from "./clients";
import { createGrant } from "./actions";

function Copy({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState("");
  useEffect(() => {
    if (!state) return;
    const timer = setTimeout(() => setState(""), 2000);
    return () => clearTimeout(timer);
  }, [state]);
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={!value}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setState("Copied");
        } catch {
          setState("Copy failed");
        }
      }}
    >
      {state === "Copied" ? <CheckIcon /> : <CopyIcon />}
      {state || label}
    </Button>
  );
}

export function McpSetup() {
  const url = useSyncExternalStore(
    () => () => {},
    () => window.location.origin + "/api/mcp",
    () => "",
  );
  const { user, loading } = useSessionUser();
  const login = useLoginHref();
  const [client, setClient] = useState(clients[0].id);
  const [limit, setLimit] = useState("0");
  const [access, setAccess] = useState<{ owner: string; key: string } | null>(null);
  const key = access && user?.id === access.owner ? access.key : "";
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!key) return;
    const t = setTimeout(() => setAccess(null), 15 * 60_000);
    return () => clearTimeout(t);
  }, [key]);
  return (
    <PageShell className="mx-auto max-w-4xl space-y-6">
      <div>
        <h1 className="page-title">Aquile MCP</h1>
        <p className="description-text mt-2">
          Connect your assistant to browse models, check prices and generate media in Aquile.
        </p>
      </div>
      <section className="space-y-4 rounded-xl bg-surface p-4 sm:p-6">
        <h2 className="section-title">Connect an assistant</h2>
        <p className="description-text">
          Choose Streamable HTTP and paste this server URL. Model search and quotes are free and require no key.
        </p>
        <div className="flex items-center gap-2">
          <Input aria-label="MCP server URL" readOnly value={url} onFocus={(e) => e.target.select()} />
          <Copy label="Copy URL" value={url} />
        </div>
        <Tabs value={client} onValueChange={setClient}>
          <TabsList activeValue={client} aria-label="Assistant" className="max-w-full">
            {clients.map((c) => (
              <TabsTrigger key={c.id} value={c.id} aria-label={c.name}>
                <ClientLogo id={c.id} />
                <span className="hidden sm:inline">{c.name}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          {clients.map((c) => {
            const command = c.command?.(url, !!key);
            return (
              <TabsContent key={c.id} value={c.id} className="space-y-3 pt-2">
                <h3 className="card-title">
                  {c.id === "claude-color" ? "Claude Code" : c.id === "openai" ? "ChatGPT and Codex" : c.name}
                </h3>
                <p className="description-text">{c.hint}</p>
                {command && (
                  <>
                    <pre className="whitespace-pre-wrap break-all rounded-lg bg-surface-inset p-3 text-xs text-foreground">
                      {command}
                    </pre>
                    <Copy label="Copy setup" value={command} />
                  </>
                )}
              </TabsContent>
            );
          })}
        </Tabs>
      </section>
      <section className="space-y-3 rounded-xl bg-surface p-4 sm:p-6">
        <h2 className="section-title">Account access</h2>
        <p className="description-text">
          Optional. A key lets your assistant read your balance and look up generations by ID, including prompts and
          private output links. Keep the limit at $0 for read-only access.
        </p>
        <p className="description-text">
          A positive limit authorizes one generation up to that amount without another confirmation. Keys expire within
          15 minutes or when your session token expires.
        </p>
        {!user ? (
          loading ? (
            <p className="description-text">Checking account…</p>
          ) : (
            <Button asChild>
              <Link href={login}>Sign in to Aquile</Link>
            </Button>
          )
        ) : !key ? (
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={async (e) => {
              e.preventDefault();
              setBusy(true);
              setError("");
              try {
                const response = await createGrant(Math.round(Number(limit) * 100));
                if (response.key) setAccess({ owner: user.id, key: response.key });
                else setError(response.error || "Could not create key.");
              } catch {
                setError("Could not create key. Try again.");
              } finally {
                setBusy(false);
              }
            }}
          >
            <label htmlFor="mcp-limit" className="field-label">
              Spending limit (USD)
              <Input
                className="mt-2"
                type="number"
                id="mcp-limit"
                required
                min={0}
                max={100}
                step="0.01"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
              />
            </label>
            <Button disabled={busy} type="submit">
              {busy ? "Creating…" : Number(limit) > 0 ? "Allow one generation" : "Create read-only key"}
            </Button>
          </form>
        ) : (
          <div className="space-y-3">
            <p role="status" className="reading-label">
              Set AQUILE_MCP_KEY to this key and reconnect using the updated setup above. Never paste it into a chat.
            </p>
            <div className="flex items-center gap-2">
              <Input
                aria-label="Private MCP key"
                readOnly
                type="password"
                value={key}
                onFocus={(e) => e.target.select()}
              />
              <Copy label="Copy key" value={key} />
            </div>
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        )}
      </section>
      <section className="space-y-2">
        <h2 className="section-title">Try a prompt</h2>
        <p className="description-text">
          Find a video model that supports 1080p and quote a five-second landscape shot of an eagle flying over a
          glacier. Wait for my approval before generating.
        </p>
      </section>
    </PageShell>
  );
}
