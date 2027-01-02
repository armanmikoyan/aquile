import Image from "next/image";

export const clients = [
  {
    id: "claude-color",
    name: "Claude",
    hint: "In Claude Code, run the command below. For account tools, set AQUILE_MCP_KEY in your private shell environment first.",
    command: (url: string, account: boolean) =>
      "claude mcp add --transport http aquile " +
      url +
      (account ? ' --header "Authorization: Bearer $AQUILE_MCP_KEY"' : ""),
  },
  {
    id: "openai",
    name: "OpenAI",
    hint: "For ChatGPT, use the URL above in a custom MCP app with no authentication for public tools. For Codex, run this command in your terminal. For account tools, set AQUILE_MCP_KEY in the environment where Codex runs.",
    command: (url: string, account: boolean) =>
      "codex mcp add aquile --url " + url + (account ? " --bearer-token-env-var AQUILE_MCP_KEY" : ""),
  },
  {
    id: "grok",
    name: "Grok Bot",
    hint: "If your Grok client supports remote MCP, add a Streamable HTTP server with the URL above. For account tools, set the Authorization header to Bearer followed by a space and your private key.",
  },
  {
    id: "cursor-color",
    name: "Cursor",
    hint: "Add this entry to your local Cursor MCP configuration. Keep secrets out of shared project files.",
    command: (url: string, account: boolean) =>
      JSON.stringify(
        {
          mcpServers: {
            aquile: { url, ...(account ? { headers: { Authorization: "Bearer ${env:AQUILE_MCP_KEY}" } } : {}) },
          },
        },
        null,
        2,
      ),
  },
];

export function ClientLogo({ id }: { id: string }) {
  return (
    <Image
      src={`/logos/mcp/${id}.svg`}
      alt=""
      width={20}
      height={20}
      unoptimized
      className={id === "openai" || id === "grok" ? "size-5 invert" : "size-5"}
    />
  );
}
