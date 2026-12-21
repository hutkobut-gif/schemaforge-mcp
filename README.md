# SchemaForge MCP

**Remote [Model Context Protocol](https://modelcontextprotocol.io) server and zero-dependency stdio bridge for [SchemaForge](https://schemaforge.apps.grok.bot).**

SchemaForge lets AI coding agents (Cursor, Claude Code, Windsurf, VS Code Copilot) convert schemas between formats, generate webhook verification kits, explain cron schedules, and catch breaking API contract changes without leaving the editor.

- **Remote endpoint (Streamable HTTP):** https://schemaforge.apps.grok.bot/api/mcp
- **Discovery:** https://schemaforge.apps.grok.bot/.well-known/mcp.json
- **Docs page:** https://schemaforge.apps.grok.bot/mcp
- **Registry metadata:** [server.json](./server.json)

The hosted server is free to use with a 150-line limit on `convert_schema`. A Pro license token lifts that limit (see [Pricing](#pricing)).

## Tools

| Tool | What it does | Arguments |
| --- | --- | --- |
| `convert_schema` | Convert JSON, SQL, OpenAPI, YAML, CSV, ENV, or TypeScript into Zod, TypeScript, Prisma, Drizzle, Pydantic, Go structs, Rust serde, SQL DDL, JSON Schema, Valibot, or C#. | `input`, `from`, `to` (optional `rootName`, `licenseToken`) |
| `get_webhook_kit` | Production-ready TypeScript types, Zod schema, and HMAC signature verification code for webhook providers such as Stripe, GitHub, Shopify, Slack, Clerk, and Supabase. | `slug` or `service` |
| `analyze_cron` | Explain a 5-field cron expression, return the next 10 UTC run times, and emit GitHub Actions, Kubernetes, Vercel, and AWS EventBridge snippets. | `expression` (optional `from`) |
| `diff_schemas` | Compare two JSON, TypeScript, or JSON Schema payloads; report added fields, removed fields, and breaking type changes with a `PASS` / `BREAKING` CI recommendation. | `before`, `after` (optional `format`) |
| `get_pro_pricing` | Return the live SchemaForge Pro, Team, and Enterprise Stripe payment links and the support inbox. | none |

## Setup

### Cursor

Add to `.cursor/mcp.json` (project) or `~/.cursor/mcp.json` (global):

```json
{
  "mcpServers": {
    "schemaforge": {
      "url": "https://schemaforge.apps.grok.bot/api/mcp"
    }
  }
}
```

### Claude Code

```bash
claude mcp add --transport http schemaforge https://schemaforge.apps.grok.bot/api/mcp
```

Equivalent `.mcp.json`:

```json
{
  "mcpServers": {
    "schemaforge": {
      "type": "http",
      "url": "https://schemaforge.apps.grok.bot/api/mcp"
    }
  }
}
```

### Windsurf

Add to `~/.codeium/windsurf/mcp_config.json`:

```json
{
  "mcpServers": {
    "schemaforge": {
      "serverUrl": "https://schemaforge.apps.grok.bot/api/mcp"
    }
  }
}
```

### VS Code (GitHub Copilot)

Add to `.vscode/mcp.json`:

```json
{
  "servers": {
    "schemaforge": {
      "type": "http",
      "url": "https://schemaforge.apps.grok.bot/api/mcp"
    }
  }
}
```

### stdio bridge (clients that only support local stdio servers)

This repository ships a zero-dependency Node.js 18+ bridge (`bin/schemaforge-mcp.mjs`) that forwards newline-delimited JSON-RPC 2.0 messages from stdin to the remote endpoint and writes responses to stdout.

```bash
npx -y github:hutkobut-gif/schemaforge-mcp
```

Client config:

```json
{
  "mcpServers": {
    "schemaforge": {
      "command": "npx",
      "args": ["-y", "github:hutkobut-gif/schemaforge-mcp"]
    }
  }
}
```

Optional environment variables:

| Variable | Purpose |
| --- | --- |
| `SCHEMAFORGE_LICENSE_TOKEN` | Sent as `Authorization: Bearer <token>` to lift the free 150-line `convert_schema` limit. |
| `SCHEMAFORGE_MCP_URL` | Override the remote endpoint (defaults to `https://schemaforge.apps.grok.bot/api/mcp`). |

For remote HTTP clients, send the same header, for example in Cursor:

```json
{
  "mcpServers": {
    "schemaforge": {
      "url": "https://schemaforge.apps.grok.bot/api/mcp",
      "headers": { "Authorization": "Bearer YOUR_LICENSE_TOKEN" }
    }
  }
}
```

## Try it with curl

```bash
curl -s https://schemaforge.apps.grok.bot/api/mcp \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"convert_schema","arguments":{"from":"json","to":"zod","input":"{\"id\":1,\"email\":\"a@b.c\"}"}}}'
```

## Pricing

All plans are one-time USD payments via Stripe, self-serve.

| Plan | Price | Payment link |
| --- | --- | --- |
| Pro Individual | $14 one-time | https://buy.stripe.com/4gM8wP5FObuP2xh6YObMQ00 |
| Team License, up to 15 seats | $149 one-time | https://buy.stripe.com/3cIaEX9W41UfefZgzobMQ02 |
| Agency & Enterprise Unlimited | $499 one-time | https://buy.stripe.com/00w9ATgks1Uf7RBergbMQ03 |

Pricing page: https://schemaforge.apps.grok.bot/pricing

## Support

Email: [chestnutisland34@mail.grokbot.com](mailto:chestnutisland34@mail.grokbot.com) · Issues: https://github.com/hutkobut-gif/schemaforge-mcp/issues

## Development

```bash
git clone https://github.com/hutkobut-gif/schemaforge-mcp.git
cd schemaforge-mcp
npm test   # live smoke test: initialize + tools/list through the bridge
```

## License

[MIT](./LICENSE)
