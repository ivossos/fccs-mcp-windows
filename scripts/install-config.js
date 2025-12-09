import fs from 'fs';
import path from 'path';
import os from 'os';

const CONFIG_PATH = path.join(os.homedir(), 'Library', 'Application Support', 'Claude', 'claude_desktop_config.json');
const PROJECT_ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BUILD_PATH = path.join(PROJECT_ROOT, 'dist', 'index.js');

async function installConfig() {
    console.log(`Checking for Claude Desktop config at: ${CONFIG_PATH}`);

    let config = { mcpServers: {} };

    if (fs.existsSync(CONFIG_PATH)) {
        try {
            const content = fs.readFileSync(CONFIG_PATH, 'utf-8');
            config = JSON.parse(content);
        } catch (e) {
            console.error('Error reading existing config:', e);
            return;
        }
    } else {
        console.log('Config file not found, creating new one.');
        // Ensure directory exists
        const configDir = path.dirname(CONFIG_PATH);
        if (!fs.existsSync(configDir)) {
            fs.mkdirSync(configDir, { recursive: true });
        }
    }

    if (!config.mcpServers) {
        config.mcpServers = {};
    }

    const serverConfig = {
        command: 'node',
        args: [BUILD_PATH],
        env: {
            FCCS_MOCK_MODE: 'true'
        }
    };

    config.mcpServers['oracle-fccs'] = serverConfig;

    try {
        fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2));
        console.log('Successfully updated Claude Desktop configuration.');
        console.log(`Added 'oracle-fccs' pointing to: ${BUILD_PATH}`);
        console.log('Please restart Claude Desktop to apply changes.');
    } catch (e) {
        console.error('Error writing config:', e);
    }
}

installConfig();
