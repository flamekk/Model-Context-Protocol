import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { createMcpExpressApp } from "@modelcontextprotocol/sdk/server/express.js";
import * as z from "zod/v4";

const host = process.env.MCP_HOST ?? "127.0.0.1";
const port = Number(process.env.MCP_PORT ?? 3000);

function jsonText(payload) {
  return {
    content: [
      {
        type: "text",
        text: JSON.stringify(payload, null, 2),
      },
    ],
  };
}

function createServer() {
  const server = new McpServer({
    name: "tp5-demo-mcp-server",
    version: "1.0.0",
  });

  server.registerTool(
    "calculate",
    {
      title: "Calculate",
      description: "Run a basic arithmetic operation on a list of numbers.",
      inputSchema: {
        operation: z
          .enum(["add", "subtract", "multiply", "divide"])
          .describe("Arithmetic operation to apply."),
        numbers: z
          .array(z.number())
          .min(2)
          .describe("At least two numbers used by the operation."),
      },
    },
    async ({ operation, numbers }) => {
      const [first, ...rest] = numbers;
      const result = rest.reduce((acc, value) => {
        if (operation === "add") return acc + value;
        if (operation === "subtract") return acc - value;
        if (operation === "multiply") return acc * value;
        if (value === 0) throw new Error("Division by zero is not allowed.");
        return acc / value;
      }, first);

      return jsonText({ operation, numbers, result });
    },
  );

  server.registerTool(
    "text_stats",
    {
      title: "Text statistics",
      description: "Count characters, words, lines, and estimate reading time for a text.",
      inputSchema: {
        text: z.string().min(1).describe("Text to analyze."),
      },
    },
    async ({ text }) => {
      const words = text.trim().split(/\s+/).filter(Boolean);
      const lines = text.split(/\r\n|\r|\n/);
      const characters = [...text].length;
      const charactersWithoutSpaces = [...text.replace(/\s/g, "")].length;
      const estimatedReadingTimeMinutes = Math.max(1, Math.ceil(words.length / 200));

      return jsonText({
        characters,
        charactersWithoutSpaces,
        words: words.length,
        lines: lines.length,
        estimatedReadingTimeMinutes,
      });
    },
  );

  return server;
}

const app = createMcpExpressApp({ host });

app.post("/mcp", async (req, res) => {
  const server = createServer();
  const transport = new StreamableHTTPServerTransport({
    sessionIdGenerator: undefined,
  });

  try {
    await server.connect(transport);
    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error("MCP request failed:", error);
    if (!res.headersSent) {
      res.status(500).json({
        jsonrpc: "2.0",
        error: {
          code: -32603,
          message: "Internal server error",
        },
        id: null,
      });
    }
  } finally {
    res.on("close", async () => {
      await transport.close();
      await server.close();
    });
  }
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", mcpEndpoint: "/mcp" });
});

app.get("/mcp", (_req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "Use POST for this stateless Streamable HTTP MCP endpoint.",
    },
    id: null,
  });
});

app.delete("/mcp", (_req, res) => {
  res.status(405).json({
    jsonrpc: "2.0",
    error: {
      code: -32000,
      message: "DELETE is not available in stateless mode.",
    },
    id: null,
  });
});

app.listen(port, host, (error) => {
  if (error) {
    console.error("Failed to start MCP server:", error);
    process.exit(1);
  }

  console.log(`MCP server ready: http://${host}:${port}/mcp`);
});

