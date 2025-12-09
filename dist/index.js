import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { loadConfig } from "./config.js";
import { createMcpServer } from "./mcp-server.js";
async function main() {
    const config = loadConfig();
    const server = await createMcpServer(config);
    const transport = new StdioServerTransport();
    await server.connect(transport);
    console.error("FCCS MCP Server running on stdio");
}
main().catch((error) => {
    console.error("Fatal error in main loop:", error);
    process.exit(1);
});
