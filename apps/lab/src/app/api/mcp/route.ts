import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/server";
import { openGrant } from "@/lib/mcp/access";
import { aquileServer } from "@/lib/mcp/server";

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== (process.env.SITE_URL || new URL(request.url).origin).replace(/\/$/, "")) {
    return new Response(null, { status: 403 });
  }
  const auth = request.headers.get("authorization");
  const grant = auth ? openGrant(auth) : null;
  if (auth && !grant) return new Response(null, { status: 401, headers: { "WWW-Authenticate": "Bearer" } });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
    enableJsonResponse: true,
  });
  const server = aquileServer(grant);
  try {
    await server.connect(transport);
    const response = await transport.handleRequest(request);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  } finally {
    await server.close();
  }
}
