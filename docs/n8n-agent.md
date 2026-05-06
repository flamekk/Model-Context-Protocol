# n8n Agent using the MCP server

This project exposes a Streamable HTTP MCP endpoint:

```text
http://127.0.0.1:3000/mcp
```

If n8n runs in Docker, `127.0.0.1` points to the container itself. Use the host machine address instead, for example:

```text
http://host.docker.internal:3000/mcp
```

## Local MCP server

Start the MCP server before configuring n8n:

```powershell
npm run server
```

For Docker-based n8n, expose the server beyond loopback:

```powershell
$env:MCP_HOST="0.0.0.0"; npm run server
```

## n8n workflow

Create a new workflow with these nodes:

1. Add a `Chat Trigger` node.
2. Add an `AI Agent` node.
3. Add an `OpenAI Chat Model` node and connect it to the AI Agent chat model input.
4. Add an `MCP Client Tool` node and connect it to the AI Agent tool input.

Configure the `MCP Client Tool` node:

```text
Endpoint: http://127.0.0.1:3000/mcp
Server Transport: HTTP Streamable
Authentication: None
Tools to Include: All
```

Configure the AI Agent:

```text
Prompt: Take from previous node automatically
System Message: Use the MCP tools when the user asks for arithmetic or text statistics.
```

Use these chat prompts to test it:

```text
Calcule 18 * 7 avec l'outil MCP.
```

```text
Analyse les statistiques de ce texte: LangChain, n8n et MCP travaillent ensemble.
```

The MCP tools exposed to n8n are:

- `calculate`
- `text_stats`

