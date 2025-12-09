import express from "express";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { loadConfig } from "./config.js";
import { createMcpServer } from "./mcp-server.js";
async function main() {
    const config = loadConfig();
    const server = await createMcpServer(config);
    const app = express();
    // Add JSON body parser middleware
    app.use(express.json());
    // Serve static files from public directory
    app.use(express.static("public"));
    // Environment variable for port, defaulting to 3000
    const port = process.env.PORT || 3000;
    let transport;
    app.get("/", (req, res) => {
        res.send(`
            <html>
                <head><title>FCCS MCP Server</title></head>
                <body>
                    <h1>FCCS MCP Server</h1>
                    <p>Server is running!</p>
                    <h2>Simple Data Query API</h2>
                    <p>Use <code>GET /api/data</code> or <code>POST /api/data</code> to query data easily:</p>
                    <h3>Example GET Request:</h3>
                    <pre>/api/data?accounts=10110,10100&periods=Jan,Feb,Mar&venturiEntity=BPS</pre>
                    <h3>Example POST Request:</h3>
                    <pre>
{
  "accounts": ["10110", "10100", "10210"],
  "periods": ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"],
  "venturiEntity": "BPS",
  "currency": "Entity Currency"
}
                    </pre>
                    <h2>Other Endpoints:</h2>
                    <ul>
                        <li><code>GET /sse</code> - SSE connection for MCP clients</li>
                        <li><code>POST /message</code> - JSON-RPC endpoint</li>
                    </ul>
                </body>
            </html>
        `);
    });
    app.get("/sse", async (req, res) => {
        console.log("New SSE connection");
        transport = new SSEServerTransport("/message", res);
        await server.connect(transport);
        // Keep the connection open
        // The transport handles the SSE headers and keep-alive
    });
    app.post("/message", async (req, res) => {
        console.log("Received message:", JSON.stringify(req.body, null, 2));
        // Handle direct JSON-RPC requests from ChatGPT (no SSE required)
        if (req.body && req.body.method) {
            try {
                let toolName;
                let toolArguments = {};
                // Handle two formats:
                // 1. Standard: method: "tools/call", params: { name: "tool_name", arguments: {} }
                // 2. ChatGPT simplified: method: "tool_name"
                if (req.body.method === "tools/call" && req.body.params) {
                    // Standard format
                    if (!req.body.params.name) {
                        throw new Error("Missing required parameter: params.name");
                    }
                    toolName = req.body.params.name;
                    toolArguments = req.body.params.arguments || {};
                }
                else if (req.body.method && req.body.method !== "tools/call") {
                    // ChatGPT simplified format: method is the tool name directly
                    toolName = req.body.method;
                    toolArguments = req.body.params?.arguments || req.body.arguments || {};
                }
                else {
                    throw new Error("Invalid request format. Expected method 'tools/call' with params.name, or method as tool name");
                }
                const params = {
                    name: toolName,
                    arguments: toolArguments
                };
                // Get the tool handler from the server
                const toolHandler = server.toolHandler;
                if (!toolHandler) {
                    throw new Error("Tool handler not available");
                }
                // Call the tool handler directly with the expected structure
                const result = await toolHandler({ params });
                // Format response as JSON-RPC
                const response = {
                    jsonrpc: "2.0",
                    id: req.body.id || 1,
                    result: result
                };
                res.json(response);
                return;
            }
            catch (error) {
                console.error("Error processing tool call:", error);
                const errorResponse = {
                    jsonrpc: "2.0",
                    id: req.body.id || 1,
                    error: {
                        code: -32603,
                        message: error.message || "Internal error",
                        data: error.stack
                    }
                };
                res.status(500).json(errorResponse);
                return;
            }
        }
        // Fallback to SSE transport for MCP clients
        if (!transport) {
            res.status(400).json({
                jsonrpc: "2.0",
                id: req.body?.id || null,
                error: {
                    code: -32600,
                    message: "SSE transport not initialized. Use /sse endpoint first, or send JSON-RPC request with method 'tools/call'"
                }
            });
            return;
        }
        await transport.handlePostMessage(req, res);
    });
    // Simple REST API endpoint for easy web access
    app.get("/api/data", async (req, res) => {
        try {
            const accounts = req.query.accounts ? req.query.accounts.split(",").map(a => a.trim()) : ["10110"];
            const periods = req.query.periods ? req.query.periods.split(",").map(p => p.trim()) : ["Jan"];
            const venturiEntity = req.query.venturiEntity || "BPS";
            const currency = req.query.currency || "Entity Currency";
            const year = req.query.year || "FY24";
            const scenario = req.query.scenario || "Actual";
            const toolHandler = server.toolHandler;
            if (!toolHandler) {
                throw new Error("Tool handler not available");
            }
            const gridDefinition = {
                suppressMissingBlocks: false,
                pov: {
                    members: [
                        [year],
                        [scenario],
                        ["FCCS_Periodic"],
                        ["FCCS_Entity Total"],
                        ["FCCS_Intercompany Top"],
                        ["FCCS_Total Data Source"],
                        ["FCCS_Movements"],
                        ["FCCS_Total Geography"],
                        [currency],
                        ["Total Custom 3"],
                        ["Total Region"],
                        [venturiEntity],
                        ["Total Custom 4"]
                    ]
                },
                columns: periods.map((period) => ({
                    members: [[period]]
                })),
                rows: accounts.map((account) => ({
                    members: [[account]]
                }))
            };
            const params = {
                name: "export_data_slice",
                arguments: {
                    cubeName: "Consol",
                    gridDefinition: gridDefinition
                }
            };
            const result = await toolHandler({ params });
            // Format response nicely
            const response = {
                success: true,
                query: {
                    accounts,
                    periods,
                    venturiEntity,
                    currency,
                    year,
                    scenario
                },
                data: result
            };
            res.json(response);
        }
        catch (error) {
            console.error("Error in /api/data:", error);
            res.status(500).json({
                success: false,
                error: error.message || "Internal error",
                details: error.stack
            });
        }
    });
    app.post("/api/data", async (req, res) => {
        try {
            const { accounts, periods, venturiEntity = "BPS", currency = "Entity Currency", year = "FY24", scenario = "Actual" } = req.body;
            if (!accounts || !Array.isArray(accounts) || accounts.length === 0) {
                return res.status(400).json({
                    success: false,
                    error: "accounts array is required"
                });
            }
            if (!periods || !Array.isArray(periods) || periods.length === 0) {
                return res.status(400).json({
                    success: false,
                    error: "periods array is required"
                });
            }
            const toolHandler = server.toolHandler;
            if (!toolHandler) {
                throw new Error("Tool handler not available");
            }
            const gridDefinition = {
                suppressMissingBlocks: false,
                pov: {
                    members: [
                        [year],
                        [scenario],
                        ["FCCS_Periodic"],
                        ["FCCS_Entity Total"],
                        ["FCCS_Intercompany Top"],
                        ["FCCS_Total Data Source"],
                        ["FCCS_Movements"],
                        ["FCCS_Total Geography"],
                        [currency],
                        ["Total Custom 3"],
                        ["Total Region"],
                        [venturiEntity],
                        ["Total Custom 4"]
                    ]
                },
                columns: periods.map((period) => ({
                    members: [[period]]
                })),
                rows: accounts.map((account) => ({
                    members: [[account]]
                }))
            };
            const params = {
                name: "export_data_slice",
                arguments: {
                    cubeName: "Consol",
                    gridDefinition: gridDefinition
                }
            };
            const result = await toolHandler({ params });
            const response = {
                success: true,
                query: {
                    accounts,
                    periods,
                    venturiEntity,
                    currency,
                    year,
                    scenario
                },
                data: result
            };
            res.json(response);
        }
        catch (error) {
            console.error("Error in /api/data POST:", error);
            res.status(500).json({
                success: false,
                error: error.message || "Internal error",
                details: error.stack
            });
        }
    });
    app.listen(port, () => {
        console.log(`FCCS MCP Server running on SSE at http://localhost:${port}/sse`);
        console.log(`Direct JSON-RPC POST requests accepted at http://localhost:${port}/message`);
    });
}
main().catch((error) => {
    console.error("Fatal error in web server:", error);
    process.exit(1);
});
