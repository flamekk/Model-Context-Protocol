import { ChatOpenAI } from "@langchain/openai";
import { MultiServerMCPClient } from "@langchain/mcp-adapters";
import { createAgent } from "langchain";
import { config } from "dotenv";

config({ override: true });

const serverUrl = process.env.MCP_SERVER_URL ?? "http://127.0.0.1:3000/mcp";
const modelName = process.env.OPENAI_MODEL ?? "gpt-4o-mini";
const prompt =
  process.argv.slice(2).join(" ") ||
  "Calcule (5 + 7 + 10), puis analyse le texte suivant: Bonjour MCP depuis LangChain.";

if (!process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY === "replace_with_your_rotated_key") {
  throw new Error("OPENAI_API_KEY is missing. Edit .env and use a rotated OpenAI key.");
}

const mcpClient = new MultiServerMCPClient({
  throwOnLoadError: true,
  prefixToolNameWithServerName: false,
  useStandardContentBlocks: true,
  mcpServers: {
    tp5: {
      transport: "http",
      url: serverUrl,
      automaticSSEFallback: false,
    },
  },
});

try {
  const tools = await mcpClient.getTools();
  console.log(`Loaded ${tools.length} MCP tools from ${serverUrl}`);

  const model = new ChatOpenAI({
    model: modelName,
    temperature: 0,
  });

  const agent = createAgent({
    model,
    tools,
    systemPrompt:
      "You are a concise assistant. Use the MCP tools whenever calculation or text statistics are requested.",
  });

  const result = await agent.invoke({
    messages: [{ role: "user", content: prompt }],
  });

  const lastMessage = result.messages.at(-1);
  console.log("\nAgent response:");
  console.log(lastMessage?.content ?? result);
} finally {
  await mcpClient.close();
}
