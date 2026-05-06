import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { CallToolResultSchema, ListToolsResultSchema } from "@modelcontextprotocol/sdk/types.js";
import "dotenv/config";

const serverUrl = process.env.MCP_SERVER_URL ?? "http://127.0.0.1:3000/mcp";

const client = new Client({
  name: "tp5-smoke-test-client",
  version: "1.0.0",
});

const transport = new StreamableHTTPClientTransport(new URL(serverUrl));

try {
  await client.connect(transport);

  const tools = await client.request({ method: "tools/list", params: {} }, ListToolsResultSchema);
  console.log("Available MCP tools:");
  for (const tool of tools.tools) {
    console.log(`- ${tool.name}: ${tool.description}`);
  }

  const calculation = await client.request(
    {
      method: "tools/call",
      params: {
        name: "calculate",
        arguments: {
          operation: "add",
          numbers: [5, 7, 10],
        },
      },
    },
    CallToolResultSchema,
  );

  console.log("\ncalculate result:");
  console.log(calculation.content.map((item) => item.text ?? "").join("\n"));
} finally {
  await transport.close();
}

