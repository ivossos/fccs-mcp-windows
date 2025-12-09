# Windows Setup Guide - gt33ttt3

Your FCCS MCP Server can run on Windows in two ways:
1. **Native Windows** (recommended - easier)
2. **WSL (Windows Subsystem for Linux)** (if you prefer Linux environment)

---

## Option 1: Native Windows 64-bit (RECOMMENDED)

### Prerequisites

1. **Node.js 18 or higher**
   - Download: https://nodejs.org/
   - Choose "LTS" version (64-bit Windows installer)
   - Verify installation:
     ```cmd
     node --version
     npm --version
     ```

2. **Git for Windows** (optional, for version control)
   - Download: https://git-scm.com/download/win

### Installation Steps

1. **Copy the project to Windows**
   - Transfer the entire `fccs-mcp` folder to your Windows machine
   - Example location: `C:\Users\YourName\Projects\fccs-mcp`

2. **Open Command Prompt or PowerShell**
   ```cmd
   cd C:\Users\YourName\Projects\fccs-mcp
   ```

3. **Install Dependencies**
   ```cmd
   npm install
   ```

4. **Build the Project**
   ```cmd
   npm run build
   ```

5. **Create .env File**

   Create a file named `.env` in the project root:
   ```
   FCCS_URL=https://epm-test.oraclecloud.com
   FCCS_USERNAME=user.name@example.com
   FCCS_PASSWORD=your_password_here
   FCCS_API_VERSION=v3
   FCCS_MOCK_MODE=true
   ```

   **PowerShell command:**
   ```powershell
   @"
   FCCS_URL=https://epm-test.oraclecloud.com
   FCCS_USERNAME=user.name@example.com
   FCCS_PASSWORD=your_password_here
   FCCS_API_VERSION=v3
   FCCS_MOCK_MODE=true
   "@ | Out-File -FilePath .env -Encoding ASCII
   ```

6. **Run the Server**

   **MCP Mode (for Claude Desktop):**
   ```cmd
   npm start
   ```

   **Web Mode (for ChatGPT):**
   ```cmd
   npm run start:web
   ```

### Configure Claude Desktop on Windows

Edit: `%APPDATA%\Claude\claude_desktop_config.json`

```json
{
  "mcpServers": {
    "gt33ttt3": {
      "command": "node",
      "args": [
        "C:\\Users\\YourName\\Projects\\fccs-mcp\\dist\\index.js"
      ],
      "env": {
        "FCCS_MOCK_MODE": "false",
        "FCCS_API_VERSION": "v3"
      }
    }
  }
}
```

**Note:** Use double backslashes `\\` in Windows paths!

### Test the Server

```cmd
REM Test web mode
curl http://localhost:3000/

REM Or use PowerShell
powershell -Command "Invoke-WebRequest -Uri http://localhost:3000/"
```

---

## Option 2: WSL (Windows Subsystem for Linux)

### Prerequisites

1. **Enable WSL**

   Open PowerShell as Administrator:
   ```powershell
   wsl --install
   ```

   Restart your computer when prompted.

2. **Install Ubuntu from Microsoft Store**
   - Open Microsoft Store
   - Search for "Ubuntu"
   - Install Ubuntu 22.04 LTS

3. **Launch Ubuntu**
   - First launch will ask you to create a username and password

### Installation in WSL

1. **Update System**
   ```bash
   sudo apt update
   sudo apt upgrade -y
   ```

2. **Install Node.js**
   ```bash
   curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
   sudo apt install -y nodejs
   ```

3. **Access Windows Files**
   ```bash
   # Windows C: drive is at /mnt/c/
   cd /mnt/c/Users/YourName/Projects/fccs-mcp

   # Or copy to Linux filesystem (faster)
   cp -r /mnt/c/Users/YourName/Projects/fccs-mcp ~/
   cd ~/fccs-mcp
   ```

4. **Install & Build**
   ```bash
   npm install
   npm run build
   ```

5. **Create .env File**
   ```bash
   cat > .env << 'EOF'
   FCCS_URL=https://epm-test.oraclecloud.com
   FCCS_USERNAME=user.name@example.com
   FCCS_PASSWORD=your_password_here
   FCCS_API_VERSION=v3
   FCCS_MOCK_MODE=true
   EOF
   ```

6. **Run the Server**
   ```bash
   # MCP mode
   npm start

   # Web mode
   npm run start:web
   ```

### Configure Claude Desktop with WSL

Edit: `%APPDATA%\Claude\claude_desktop_config.json`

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

---

## Windows-Specific Notes

### Path Differences

**Windows Native:**
- Uses backslashes: `C:\Users\Name\Projects\fccs-mcp`
- In JSON config, escape them: `C:\\Users\\Name\\Projects\\fccs-mcp`

**WSL:**
- Uses forward slashes: `/home/username/fccs-mcp`
- Windows drives at: `/mnt/c/`, `/mnt/d/`, etc.

### Running as Windows Service (Optional)

To run the server as a Windows service:

1. **Install node-windows**
   ```cmd
   npm install -g node-windows
   ```

2. **Create service script** (`install-service.js`):
   ```javascript
   const Service = require('node-windows').Service;

   const svc = new Service({
     name: 'gt33ttt3',
     description: 'FCCS MCP Server',
     script: 'C:\\Users\\YourName\\Projects\\fccs-mcp\\dist\\web.js'
   });

   svc.on('install', () => {
     svc.start();
   });

   svc.install();
   ```

3. **Install the service**
   ```cmd
   node install-service.js
   ```

### Firewall Configuration

If accessing from other machines:

1. Open Windows Firewall
2. Add inbound rule for port 3000
3. Or use PowerShell:
   ```powershell
   New-NetFirewallRule -DisplayName "FCCS MCP" -Direction Inbound -LocalPort 3000 -Protocol TCP -Action Allow
   ```

---

## Performance Comparison

| Feature | Native Windows | WSL |
|---------|---------------|-----|
| **Speed** | Fast | Very Fast |
| **Compatibility** | 100% | 100% |
| **File Access** | Direct | Via /mnt/ (slower) |
| **Setup** | Easier | More steps |
| **Tools** | Windows tools | Linux tools |

**Recommendation:** Use **Native Windows** for simplicity and direct file access.

---

## Troubleshooting

### Native Windows Issues

**"npm not recognized"**
- Restart Command Prompt after installing Node.js
- Or add to PATH: `C:\Program Files\nodejs\`

**Permission errors**
- Run Command Prompt as Administrator
- Or use: `npm install --no-optional`

**Port already in use**
```cmd
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### WSL Issues

**"command not found"**
- Make sure Node.js is installed in WSL (not just Windows)
- Run: `which node` to verify

**File permission errors**
- Copy project to Linux filesystem: `~/fccs-mcp`
- Avoid working directly in `/mnt/c/`

**WSL not starting**
```powershell
wsl --shutdown
wsl
```

---

## Development on Windows

### Recommended Tools

1. **VS Code**
   - Download: https://code.visualstudio.com/
   - Install "WSL" extension (if using WSL)
   - Open project: `code C:\Users\YourName\Projects\fccs-mcp`

2. **Windows Terminal**
   - Download from Microsoft Store
   - Better than Command Prompt

3. **Git Bash** (alternative to CMD)
   - Included with Git for Windows
   - Unix-like commands on Windows

### VS Code Configuration

If using WSL, open project in WSL context:
```cmd
wsl
cd ~/fccs-mcp
code .
```

This opens VS Code with WSL integration.

---

## Building for Windows

The project is already cross-platform compatible:
- ✅ Node.js works on Windows
- ✅ TypeScript compiles on Windows
- ✅ All dependencies support Windows
- ✅ No Linux-specific code

Just run:
```cmd
npm install
npm run build
npm start
```

---

## Next Steps

1. ✅ Choose: Native Windows or WSL
2. ✅ Install Node.js
3. ✅ Copy project to Windows
4. ✅ Run `npm install && npm run build`
5. ✅ Create `.env` file
6. ✅ Run `npm start` or `npm run start:web`
7. ✅ Configure Claude Desktop (if using MCP mode)

---

## Cloud Deployment from Windows

The Google Cloud Run deployment also works from Windows:

1. **Install gcloud CLI for Windows**
   - Download: https://cloud.google.com/sdk/docs/install

2. **Deploy from Windows**
   ```cmd
   gcloud run deploy gt33ttt3 ^
     --source . ^
     --platform managed ^
     --region us-central1 ^
     --allow-unauthenticated ^
     --set-env-vars FCCS_MOCK_MODE=true,FCCS_API_VERSION=v3
   ```

**Note:** Use `^` for line continuation in Windows CMD, or just put it on one line.

---

## Summary

**Your app works on Windows!** 🎉

- ✅ Native Windows 64-bit support
- ✅ WSL support
- ✅ All features work the same
- ✅ Easy to set up
- ✅ Can deploy to cloud from Windows

Choose whichever option you're more comfortable with!
