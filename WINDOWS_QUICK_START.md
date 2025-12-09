# 🪟 Windows Quick Start - gt33ttt3

## ✅ Yes! Your app runs perfectly on Windows 64-bit

Both **Native Windows** and **WSL** are fully supported.

---

## Option 1: Native Windows (EASIEST)

### Step 1: Prerequisites
1. Download and install **Node.js LTS** (64-bit): https://nodejs.org/
2. Verify installation (open Command Prompt):
   ```cmd
   node --version
   npm --version
   ```

### Step 2: Copy Project
Transfer the `fccs-mcp` folder to your Windows machine.
Example: `C:\Users\YourName\Projects\fccs-mcp`

### Step 3: Automated Setup
Double-click: **`setup-windows.bat`**

This will:
- Install dependencies
- Build the project
- Create `.env` file
- Verify everything works

### Step 4: Start the Server

**For ChatGPT (Web Mode):**
Double-click: **`start-web.bat`**

**For Claude Desktop (MCP Mode):**
Double-click: **`start-mcp.bat`**

**Manual start:**
```cmd
cd C:\Users\YourName\Projects\fccs-mcp

REM Web mode
npm run start:web

REM MCP mode
npm start
```

### Step 5: Test
Open browser: http://localhost:3000/

Should see: "FCCS MCP Server is running. Connect via SSE at /sse"

---

## Option 2: WSL (Linux on Windows)

### Step 1: Enable WSL
Open PowerShell as Administrator:
```powershell
wsl --install
```
Restart computer.

### Step 2: Install Ubuntu
- Open Microsoft Store
- Search "Ubuntu 22.04 LTS"
- Install and launch

### Step 3: Install Node.js in WSL
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
```

### Step 4: Copy Project
```bash
# Copy from Windows to Linux
cp -r /mnt/c/Users/YourName/Projects/fccs-mcp ~/
cd ~/fccs-mcp
```

### Step 5: Setup
```bash
npm install
npm run build

# Create .env
cat > .env << 'EOF'
FCCS_MOCK_MODE=true
FCCS_API_VERSION=v3
EOF
```

### Step 6: Run
```bash
# Web mode
npm run start:web

# MCP mode
npm start
```

---

## Configure Claude Desktop on Windows

### Find the Config File
Location: `%APPDATA%\Claude\claude_desktop_config.json`

Press `Win + R`, type:
```
%APPDATA%\Claude
```

### Edit the Config

**Native Windows:**
```json
{
  "mcpServers": {
    "gt33ttt3": {
      "command": "node",
      "args": [
        "C:\\Users\\YourName\\Projects\\fccs-mcp\\dist\\index.js"
      ],
      "env": {
        "FCCS_MOCK_MODE": "true",
        "FCCS_API_VERSION": "v3"
      }
    }
  }
}
```

**WSL:**
```json
{
  "mcpServers": {
    "gt33ttt3": {
      "command": "wsl",
      "args": [
        "bash",
        "-c",
        "cd ~/fccs-mcp && node dist/index.js"
      ],
      "env": {
        "FCCS_MOCK_MODE": "true",
        "FCCS_API_VERSION": "v3"
      }
    }
  }
}
```

**Important:** Use `\\` (double backslash) in Windows paths!

---

## Files Created for Windows

✅ **`setup-windows.bat`** - One-click setup
✅ **`start-web.bat`** - Start in web mode
✅ **`start-mcp.bat`** - Start in MCP mode
✅ **`WINDOWS_SETUP.md`** - Complete guide

---

## Compatibility

| Feature | Native Windows | WSL |
|---------|---------------|-----|
| Node.js | ✅ Yes | ✅ Yes |
| TypeScript | ✅ Yes | ✅ Yes |
| All Tools | ✅ Yes | ✅ Yes |
| Bilingual | ✅ Yes | ✅ Yes |
| Claude Desktop | ✅ Yes | ✅ Yes |
| Web Mode | ✅ Yes | ✅ Yes |

**Everything works!** No limitations on Windows.

---

## Troubleshooting

### "npm not recognized"
- Restart Command Prompt after installing Node.js
- Or restart computer

### Port 3000 in use
```cmd
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Permission errors
- Right-click Command Prompt → "Run as Administrator"

### WSL not found
```powershell
# In PowerShell as Admin
wsl --install
# Restart computer
```

---

## Development on Windows

### Recommended Tools
1. **VS Code** - https://code.visualstudio.com/
2. **Windows Terminal** - Microsoft Store
3. **Git for Windows** - https://git-scm.com/

### Open in VS Code
```cmd
cd C:\Users\YourName\Projects\fccs-mcp
code .
```

---

## Cloud Deployment from Windows

Your already-deployed service works from anywhere!

**Service URL:** `https://gt33ttt3-241840460713.us-central1.run.app`

To redeploy from Windows:
1. Install gcloud CLI: https://cloud.google.com/sdk/docs/install
2. Run:
   ```cmd
   gcloud run deploy gt33ttt3 --source . --region us-central1
   ```

---

## Summary

✅ **Native Windows 64-bit** - Fully supported (recommended)
✅ **WSL** - Fully supported
✅ **Easy setup** - Just run `setup-windows.bat`
✅ **Claude Desktop** - Works on Windows
✅ **Web mode** - Works on Windows
✅ **All features** - No limitations

**Recommendation:** Use **Native Windows** for simplicity!

---

## Quick Commands

```cmd
REM Setup (first time only)
setup-windows.bat

REM Start web server (for ChatGPT)
start-web.bat

REM Start MCP server (for Claude Desktop)
start-mcp.bat

REM Or manually:
npm install          # Install dependencies
npm run build        # Build TypeScript
npm run start:web    # Web mode
npm start            # MCP mode
```

Your app is **100% Windows compatible!** 🪟✅
