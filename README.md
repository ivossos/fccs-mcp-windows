# gt33ttt3 - FCCS MCP Server

Oracle EPM Cloud FCCS operations with bilingual support (English/Portuguese)

---

## 🚀 Quick Start

### Already Deployed!
Your service is live at:
```
https://gt33ttt3-241840460713.us-central1.run.app
```

### Local Setup

**macOS/Linux:**
```bash
npm install
npm run build
npm run start:web
```

**Windows:**
Double-click `setup-windows.bat`

---

## 📚 Documentation

### Getting Started
- **`WINDOWS_QUICK_START.md`** - Windows setup (easiest)
- **`WINDOWS_SETUP.md`** - Complete Windows guide
- **`DEPLOY_NOW.md`** - Google Cloud Run deployment
- **`DEPLOYMENT_SUCCESS.md`** - Your deployed service info

### ChatGPT Integration
- **`CHATGPT_SETUP_FINAL.md`** - ChatGPT Custom GPT setup
- **`PASTE_THIS_SCHEMA.md`** - OpenAPI schema
- **`MINIMAL_SCHEMA.json`** - Schema file

### Features & Examples
- **`BILINGUAL_SUPPORT.md`** - English/Portuguese features
- **`EXAMPLES_EN.md`** - English examples
- **`EXAMPLES_PT.md`** - Portuguese examples

### Deployment Options
- **`GOOGLE_CLOUD_RUN_DEPLOYMENT.md`** - Google Cloud Run (current)
- **`RENDER_DEPLOYMENT.md`** - Render.com alternative
- **`CHATGPT_DEPLOYMENT.md`** - General ChatGPT guide

---

## ✨ Features

- ✅ **9 FCCS Tools** - Full operations suite
- ✅ **Bilingual** - English & Portuguese auto-detect
- ✅ **Mock Mode** - Test without real FCCS
- ✅ **Investment Memos** - Generate Word documents
- ✅ **Cross-Platform** - macOS, Linux, Windows, WSL
- ✅ **Cloud-Ready** - Deployed on Google Cloud Run
- ✅ **Free Tier** - Auto-scales to zero

---

## 🛠️ Available Tools

1. **get_application_info** - Get FCCS application details
2. **list_jobs** - List recent jobs
3. **get_job_status** - Check job status
4. **run_business_rule** - Execute business rules
5. **run_mdx_query** - Query data with MDX
6. **get_dimensions** - List all dimensions
7. **get_members** - Get dimension members
8. **run_data_rule** - Execute data load rules
9. **generate_investment_memo** - Create financial analysis

---

## 🌍 Bilingual Support

**Automatic language detection:**
- Detects English or Portuguese from user input
- Responds in detected language
- All tool descriptions in both languages

**Examples:**
```
English: "Show me all dimensions"
Portuguese: "Mostre-me todas as dimensões"
```

---

## 💻 Platform Support

### macOS
```bash
npm install && npm run build && npm start
```

### Linux
```bash
npm install && npm run build && npm start
```

### Windows (Native)
```cmd
setup-windows.bat
start-web.bat
```

### Windows (WSL)
```bash
npm install && npm run build && npm start
```

**All platforms fully supported!**

---

## 🎯 Usage Modes

### 1. MCP Mode (Claude Desktop)
```bash
npm start
```
Configure in Claude Desktop's `claude_desktop_config.json`

### 2. Web Mode (ChatGPT / API)
```bash
npm run start:web
```
Access at: `http://localhost:3000`

### 3. Cloud Deployed
Already live at: `https://gt33ttt3-241840460713.us-central1.run.app`

---

## ⚙️ Configuration

### Environment Variables

Create `.env` file:
```env
FCCS_MOCK_MODE=true
FCCS_API_VERSION=v3
FCCS_URL=https://your-instance.oraclecloud.com
FCCS_USERNAME=your.email@company.com
FCCS_PASSWORD=your_password
```

### Mock Mode (Default)
- Uses test data
- No real FCCS connection needed
- Perfect for development

### Production Mode
Set `FCCS_MOCK_MODE=false` and provide real credentials

---

## 📦 Project Structure

```
fccs-mcp/
├── src/
│   ├── analysis/          # Financial analysis
│   ├── reporting/         # Memo generation
│   ├── services/          # Mock services
│   ├── utils/             # Language detection
│   ├── config.ts          # Configuration
│   ├── fccs.ts            # FCCS client
│   ├── mcp-server.ts      # MCP server
│   ├── web.ts             # Web server
│   └── index.ts           # Entry point
├── dist/                  # Compiled JavaScript
├── docs/                  # Documentation
├── setup-windows.bat      # Windows setup
├── start-web.bat          # Start web mode
├── start-mcp.bat          # Start MCP mode
└── package.json           # Dependencies
```

---

## 🔧 Development

### Build
```bash
npm run build
```

### Watch Mode
```bash
npm run dev
```

### Test
```bash
npm test
```

---

## 🌐 Deployment

### Google Cloud Run (Current)
```bash
gcloud run deploy gt33ttt3 \
  --source . \
  --region us-central1 \
  --allow-unauthenticated
```

See `DEPLOY_NOW.md` for details.

### Render.com
Uses `render.yaml` for automatic deployment.
See `RENDER_DEPLOYMENT.md` for details.

---

## 💰 Cost

**FREE tier eligible:**
- Google Cloud Run: 2M requests/month free
- Auto-scales to zero when idle
- Current deployment: $0/month (mock mode)

---

## 📖 Quick Commands

```bash
# Setup
npm install              # Install dependencies
npm run build            # Build TypeScript

# Run
npm start                # MCP mode
npm run start:web        # Web mode

# Development
npm run dev              # Watch mode
npm test                 # Run tests

# Cloud
gcloud run deploy        # Deploy to Cloud Run
```

---

## 🪟 Windows Users

**Easy setup:**
1. Double-click `setup-windows.bat`
2. Double-click `start-web.bat` or `start-mcp.bat`

See `WINDOWS_QUICK_START.md` for details.

---

## 🤝 Integration

### Claude Desktop
Edit `claude_desktop_config.json` to add the MCP server.
See docs for platform-specific paths.

### ChatGPT Custom GPT
1. Create Custom GPT
2. Add Action with OpenAPI schema
3. Use deployed URL or local server

See `CHATGPT_SETUP_FINAL.md` for step-by-step guide.

---

## 📝 License

ISC

---

## 🆘 Support

**Check these files for help:**
- Setup issues: `WINDOWS_SETUP.md` or platform docs
- ChatGPT: `CHATGPT_SETUP_FINAL.md`
- Deployment: `DEPLOY_NOW.md`
- Features: `BILINGUAL_SUPPORT.md`

**Test your service:**
```bash
curl https://gt33ttt3-241840460713.us-central1.run.app/
```

---

## ✅ Status

- ✅ Deployed to Google Cloud Run
- ✅ Running in mock mode
- ✅ Bilingual support enabled
- ✅ All 9 tools operational
- ✅ Windows compatible
- ✅ Free tier eligible

**Service URL:** https://gt33ttt3-241840460713.us-central1.run.app

---

**Ready to use!** 🚀

For detailed instructions, see the documentation files listed above.
