# Windows Deployment Package

This package contains everything needed to run the FCCS MCP Server on Windows.

## Quick Start

1. Extract this zip file to a folder on your Windows machine
2. Open Command Prompt in the extracted folder
3. Run: setup-windows.bat
4. After setup completes, run: start-web.bat (for web mode) or start-mcp.bat (for MCP mode)

## What's Included

- **dist/** - Compiled JavaScript files
- **public/** - Web interface files
- **package.json** - Node.js dependencies definition
- **setup-windows.bat** - Automated setup script
- **start-web.bat** - Start web server
- **start-mcp.bat** - Start MCP server
- **.env.example** - Environment variables template
- **Ravi_ExportedMetadata_Account.csv** - Account dimension metadata
- **Ravi_ExportedMetadata_Entity.csv** - Entity dimension metadata

## Prerequisites

- Node.js 18 or higher (https://nodejs.org/)
- Windows 10/11 64-bit

## Configuration

1. Copy .env.example to .env
2. Edit .env with your FCCS credentials
3. Set FCCS_MOCK_MODE=false for production use

## Installation Steps

After extracting:

``cmd
REM Install dependencies
npm install --production

REM Or use the automated setup
setup-windows.bat
``

## Running the Server

**Web Mode** (for ChatGPT integration):
``cmd
start-web.bat
``
Access at: http://localhost:3000

**MCP Mode** (for Claude Desktop):
``cmd
start-mcp.bat
``

## Troubleshooting

- If 
pm is not recognized, restart Command Prompt after installing Node.js
- If port 3000 is in use, change the port in dist/web.js or stop the conflicting service
- Check WINDOWS_SETUP.md for detailed troubleshooting

## Support

See README.md and WINDOWS_SETUP.md for more information.
