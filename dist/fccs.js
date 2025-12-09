import axios from 'axios';
import { MOCK_APPLICATIONS, MOCK_JOBS, MOCK_JOB_STATUS, MOCK_RULE_RESULT, MOCK_DIMENSIONS, MOCK_MEMBERS, MOCK_DATA_RULE_RESULT } from './mockData.js';
export class FccsClient {
    client;
    fcmClient;
    config;
    adminMode = false;
    constructor(config) {
        this.config = config;
        // If in mock mode, we don't need real credentials or client
        if (config.FCCS_MOCK_MODE) {
            // Create a dummy client or just leave it undefined if we guard all calls
            // But we initialized it as AxiosInstance. Let's make it optional or cast.
            // For safety, let's create a dummy one or just not initialize it and ensure we don't use it.
            // However, to keep TS happy without changing type to optional, let's just init it with base config
            // or better, let's check credentials if NOT in mock mode.
            this.client = axios.create(); // Dummy
            this.fcmClient = axios.create(); // Dummy
            return;
        }
        if (!config.FCCS_URL || !config.FCCS_USERNAME || !config.FCCS_PASSWORD) {
            throw new Error("Missing FCCS credentials (URL, USERNAME, PASSWORD) required for real connection.");
        }
        const baseURL = `${config.FCCS_URL}/HyperionPlanning/rest/${config.FCCS_API_VERSION}/applications`;
        const fcmBaseURL = `${config.FCCS_URL}/HyperionPlanning/rest/fcmapi/v1`;
        // Basic Auth is common for EPM Cloud REST APIs, but sometimes token-based is used.
        // We'll start with Basic Auth as it's standard for many EPM integrations.
        const auth = Buffer.from(`${config.FCCS_USERNAME}:${config.FCCS_PASSWORD}`).toString('base64');
        this.client = axios.create({
            baseURL,
            headers: {
                'Authorization': `Basic ${auth}`,
                'Content-Type': 'application/json',
            },
            // Don't throw on any status, handle them manually
            validateStatus: () => true,
        });
        // FCM API client for reports (uses same auth but different base URL)
        this.fcmClient = axios.create({
            baseURL: fcmBaseURL,
            headers: {
                'Authorization': `Basic ${auth}`,
                'Content-Type': 'application/json',
            },
            validateStatus: () => true,
        });
    }
    // Helper to get the application name. 
    // Often the URL structure is .../applications/{appName}/...
    // We might need to fetch the app name first or assume it's passed or discoverable.
    // For now, let's assume we list applications to find the first one if not provided,
    // or we can just query the 'applications' endpoint.
    async getApplications() {
        if (this.config.FCCS_MOCK_MODE) {
            return MOCK_APPLICATIONS;
        }
        try {
            const response = await this.client.get('/');
            const data = response.data;
            // Check if application is in admin mode
            if (data.items && data.items.length > 0 && data.items[0].adminMode === true) {
                this.adminMode = true;
                console.error(`Application "${data.items[0].name}" is in ADMIN MODE`);
            }
            return data;
        }
        catch (error) {
            const status = error.response?.status;
            const statusText = error.response?.statusText;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to get applications: ${errorMessage} (Status: ${status} ${statusText || ''})`);
        }
    }
    getQueryParams(hasExistingQuery = false) {
        // Add admin mode parameter if application is in admin mode
        if (!this.adminMode) {
            return '';
        }
        // Use & if there's already a query string, ? if not
        return hasExistingQuery ? '&adminMode=true' : '?adminMode=true';
    }
    async getJobStatus(appName, jobId) {
        if (this.config.FCCS_MOCK_MODE) {
            return MOCK_JOB_STATUS[jobId] || { jobId, status: "Unknown", details: "Mock job not found" };
        }
        try {
            const response = await this.client.get(`/${appName}/jobs/${jobId}${this.getQueryParams()}`);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to get job status for ${jobId}: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async listJobs(appName) {
        if (this.config.FCCS_MOCK_MODE) {
            return MOCK_JOBS;
        }
        try {
            const response = await this.client.get(`/${appName}/jobs${this.getQueryParams()}`);
            if (response.status === 200) {
                return response.data;
            }
            else {
                // Return empty jobs list if endpoint returns non-200
                return { items: [] };
            }
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            // Return empty list instead of throwing for jobs
            console.error(`Warning: Could not list jobs: ${errorMessage} (Status: ${status || 'N/A'})`);
            return { items: [] };
        }
    }
    async runBusinessRule(appName, ruleName, parameters = {}) {
        if (this.config.FCCS_MOCK_MODE) {
            return { ...MOCK_RULE_RESULT, jobName: ruleName };
        }
        try {
            const payload = {
                jobType: "Rules",
                jobName: ruleName,
                parameters
            };
            const response = await this.client.post(`/${appName}/jobs${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to run business rule ${ruleName}: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async getDimensions(appName) {
        if (this.config.FCCS_MOCK_MODE) {
            return MOCK_DIMENSIONS;
        }
        // Try multiple endpoint variations for FCCS compatibility
        const endpoints = [
            `/${appName}/dimensions${this.getQueryParams()}`,
            `/${appName}/dimensions`,
            `/${appName}/metadata/dimensions${this.getQueryParams()}`,
            `/${appName}/metadata/dimensions`,
        ];
        let lastError = null;
        for (const endpoint of endpoints) {
            try {
                const response = await this.client.get(endpoint);
                if (response.status === 200 && response.data) {
                    return response.data;
                }
            }
            catch (error) {
                lastError = error;
                // Continue to next endpoint if this one fails
                continue;
            }
        }
        // If all endpoints failed, try to get dimensions via application info
        // Some FCCS instances expose dimension info in application metadata
        try {
            const apps = await this.getApplications();
            if (apps.items && apps.items.length > 0) {
                // Return standard FCCS dimensions as fallback
                return {
                    items: [
                        { name: "Years", type: "Time" },
                        { name: "Period", type: "Time" },
                        { name: "Scenario", type: "Scenario" },
                        { name: "View", type: "View" },
                        { name: "Entity", type: "Entity" },
                        { name: "Consolidation", type: "Consolidation" },
                        { name: "Account", type: "Account" },
                        { name: "ICP", type: "ICP" },
                        { name: "Data Source", type: "Data Source" },
                        { name: "Movement", type: "Movement" },
                        { name: "Multi-GAAP", type: "Multi-GAAP" },
                    ],
                    note: "Standard FCCS dimensions (endpoint not available, using standard list)"
                };
            }
        }
        catch (e) {
            // Ignore fallback errors
        }
        // If all attempts failed, provide helpful error message
        const status = lastError?.response?.status;
        const errorMessage = lastError?.response?.data?.message || lastError?.message || 'Unknown error';
        // Check if this is a known limitation (404/405 errors)
        if (status === 404 || status === 405) {
            throw new Error(`⚠️ Dimensions endpoint not available via REST API (Status: ${status}).\n\n` +
                `This is a known limitation of the FCCS REST API. Your FCCS instance may not expose dimensions via REST endpoints.\n\n` +
                `✅ What works:\n` +
                `  - get_application_info\n` +
                `  - list_jobs, get_job_status\n` +
                `  - run_business_rule, run_data_rule\n` +
                `  - get_journals, get_journal_details\n\n` +
                `❌ What doesn't work:\n` +
                `  - get_dimensions (may use fallback)\n` +
                `  - get_members (dimension members)\n` +
                `  - run_mdx_query (MDX queries)\n\n` +
                `💡 Alternatives:\n` +
                `  1. Use FCCS web interface: Application → Dimensions\n` +
                `  2. Use Smart View / Excel to browse dimensions\n` +
                `  3. Set FCCS_MOCK_MODE=true in .env for testing with mock data\n\n` +
                `See FCCS_API_LIMITATIONS.md for more details.`);
        }
        throw new Error(`Failed to get dimensions: ${errorMessage} (Status: ${status || 'N/A'}). Tried multiple endpoint variations.`);
    }
    async getMembers(appName, dimensionName) {
        if (this.config.FCCS_MOCK_MODE) {
            return MOCK_MEMBERS;
        }
        // Try multiple endpoint variations for FCCS compatibility
        const endpoints = [
            `/${appName}/dimensions/${dimensionName}/members${this.getQueryParams()}`,
            `/${appName}/dimensions/${dimensionName}/members`,
            `/${appName}/metadata/dimensions/${dimensionName}/members${this.getQueryParams()}`,
            `/${appName}/metadata/dimensions/${dimensionName}/members`,
            `/${appName}/dimensions/${dimensionName}${this.getQueryParams()}`,
            `/${appName}/dimensions/${dimensionName}`,
        ];
        let lastError = null;
        for (const endpoint of endpoints) {
            try {
                const response = await this.client.get(endpoint);
                if (response.status === 200 && response.data) {
                    return response.data;
                }
                else if (response.status !== 404) {
                    // Store non-404 errors for better diagnostics
                    lastError = {
                        response: {
                            status: response.status,
                            statusText: response.statusText,
                            data: response.data
                        },
                        message: `HTTP ${response.status} ${response.statusText}`
                    };
                }
            }
            catch (error) {
                lastError = error;
                continue;
            }
        }
        const status = lastError?.response?.status;
        const statusText = lastError?.response?.statusText;
        const errorData = lastError?.response?.data;
        const errorMessage = errorData?.message || errorData?.error || lastError?.message || 'Unknown error';
        // Check if this is a known limitation (404/405 errors)
        if (status === 404 || status === 405) {
            throw new Error(`⚠️ Dimension members endpoint not available via REST API (Status: ${status} ${statusText || ''}).\n\n` +
                `This is a known limitation of the FCCS REST API. Your FCCS instance does not expose dimension members via REST endpoints.\n\n` +
                `✅ What works:\n` +
                `  - get_application_info\n` +
                `  - list_jobs, get_job_status\n` +
                `  - run_business_rule, run_data_rule\n` +
                `  - get_journals, get_journal_details\n\n` +
                `❌ What doesn't work:\n` +
                `  - get_members (dimension members)\n` +
                `  - run_mdx_query (MDX queries)\n\n` +
                `💡 Alternatives:\n` +
                `  1. Use FCCS web interface: Application → Dimensions → ${dimensionName}\n` +
                `  2. Use Smart View / Excel to browse dimensions\n` +
                `  3. Set FCCS_MOCK_MODE=true in .env for testing with mock data\n\n` +
                `See FCCS_API_LIMITATIONS.md for more details.`);
        }
        throw new Error(`Failed to get members for ${dimensionName}: ${errorMessage} (Status: ${status || 'N/A'} ${statusText || ''}). Tried REST API endpoints and MDX fallback.`);
    }
    async getDimensionHierarchy(appName, dimensionName, options) {
        const { memberName, depth = 5, includeMetadata = false } = options || {};
        const maxDepth = Math.max(0, depth);
        const membersResponse = await this.getMembers(appName, dimensionName);
        const memberItems = Array.isArray(membersResponse?.items)
            ? membersResponse.items
            : Array.isArray(membersResponse)
                ? membersResponse
                : (membersResponse?.members || []);
        if (!Array.isArray(memberItems) || memberItems.length === 0) {
            return {
                dimension: dimensionName,
                requestedMember: memberName || null,
                depth: maxDepth,
                hierarchy: [],
                note: "No members returned for this dimension."
            };
        }
        const normalizeName = (member) => member?.memberName || member?.name || member?.alias || member?.id || member?.uid;
        const normalizeParent = (member) => member?.parentName ||
            member?.parent ||
            member?.parent_member_name ||
            member?.parent_member ||
            member?.parentAlias ||
            member?.parentId;
        const nodeMap = new Map();
        for (const member of memberItems) {
            const name = normalizeName(member);
            if (!name || nodeMap.has(name)) {
                continue;
            }
            const description = member?.description || member?.alias || member?.memberDescription;
            const entry = {
                node: {
                    name,
                    description,
                    ...(includeMetadata ? { metadata: member } : {}),
                    children: [],
                },
                parentName: normalizeParent(member) || null,
            };
            nodeMap.set(name, entry);
        }
        if (nodeMap.size === 0) {
            return {
                dimension: dimensionName,
                requestedMember: memberName || null,
                depth: maxDepth,
                hierarchy: [],
                note: "No valid member names were returned for this dimension."
            };
        }
        const rootNodes = [];
        nodeMap.forEach((entry, name) => {
            if (entry.parentName && nodeMap.has(entry.parentName)) {
                nodeMap.get(entry.parentName).node.children.push(entry.node);
            }
            else {
                rootNodes.push(entry.node);
            }
        });
        const findNode = (targetName) => {
            if (nodeMap.has(targetName)) {
                return nodeMap.get(targetName).node;
            }
            const lower = targetName.toLowerCase();
            for (const [key, entry] of nodeMap.entries()) {
                if (key.toLowerCase() === lower) {
                    return entry.node;
                }
            }
            return null;
        };
        const pruneNode = (node, remainingDepth) => {
            const pruned = {
                name: node.name,
            };
            if (node.description) {
                pruned.description = node.description;
            }
            if (includeMetadata && node.metadata) {
                pruned.metadata = node.metadata;
            }
            if (remainingDepth > 0 && node.children.length > 0) {
                pruned.children = node.children.map(child => pruneNode(child, remainingDepth - 1));
            }
            else {
                pruned.children = [];
                if (node.children.length > 0) {
                    pruned.truncatedChildren = node.children.length;
                }
            }
            return pruned;
        };
        const targets = memberName
            ? (() => {
                const node = findNode(memberName);
                if (!node) {
                    throw new Error(`Member "${memberName}" was not found in dimension "${dimensionName}".`);
                }
                return [node];
            })()
            : rootNodes;
        return {
            dimension: dimensionName,
            requestedMember: memberName || null,
            depth: maxDepth,
            totalMembers: memberItems.length,
            hierarchy: targets.map(node => pruneNode(node, maxDepth)),
        };
    }
    async runDataRule(appName, ruleName, startPeriod, endPeriod, importMode = "REPLACE", exportMode = "STORE_DATA") {
        if (this.config.FCCS_MOCK_MODE) {
            return { ...MOCK_DATA_RULE_RESULT, jobName: ruleName };
        }
        try {
            // Data Load Rules are often executed as jobs of type "DATARULE" or similar in Planning
            // Or via specific Data Management endpoints. We'll assume the standard Job framework here.
            const payload = {
                jobType: "DATARULE",
                jobName: ruleName,
                parameters: {
                    startPeriod,
                    endPeriod,
                    importMode,
                    exportMode
                }
            };
            const response = await this.client.post(`/${appName}/jobs${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to run data rule ${ruleName}: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    // FCCS-Specific Tools based on Oracle REST API Documentation
    // Reference: https://docs.oracle.com/en/cloud/saas/enterprise-performance-management-common/prest/
    async getJournals(appName, filters, offset = 0, limit = 100) {
        if (this.config.FCCS_MOCK_MODE) {
            return { items: [], offset, limit, count: 0 };
        }
        try {
            let query = '';
            if (filters) {
                const queryParts = [];
                if (filters.scenario)
                    queryParts.push(`"scenario":"${filters.scenario}"`);
                if (filters.year)
                    queryParts.push(`"year":"${filters.year}"`);
                if (filters.period)
                    queryParts.push(`"period":"${filters.period}"`);
                if (filters.status)
                    queryParts.push(`"status":"${filters.status}"`);
                if (queryParts.length > 0) {
                    query = `?q={${queryParts.join(',')}}&offset=${offset}&limit=${limit}`;
                }
                else {
                    query = `?offset=${offset}&limit=${limit}`;
                }
            }
            else {
                query = `?offset=${offset}&limit=${limit}`;
            }
            const response = await this.client.get(`/${appName}/journals${query}${this.getQueryParams(query.length > 0)}`);
            if (response.status === 200) {
                const data = response.data;
                // Check if no journals exist
                if (data.items && data.items.length === 0) {
                    return {
                        ...data,
                        message: "No journals currently exist in the system.",
                        suggestion: "Journals can be created in FCCS: Journals > Create Journal",
                        note: "This is normal if no journals have been created yet"
                    };
                }
                return data;
            }
            if (response.status === 404 || response.status === 405) {
                return {
                    items: [],
                    offset,
                    limit,
                    count: 0,
                    status: "Not Available",
                    message: "Journals endpoint is not available via REST API in this FCCS instance.",
                    suggestion: "Use the FCCS web interface: Journals > Manage Journals"
                };
            }
            return { items: [], offset, limit, count: 0 };
        }
        catch (error) {
            const status = error.response?.status;
            if (status === 404 || status === 405) {
                return {
                    items: [],
                    offset,
                    limit,
                    count: 0,
                    status: "Not Available",
                    message: "Journals endpoint is not available via REST API.",
                    suggestion: "Use the FCCS web interface for journal management"
                };
            }
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to get journals: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async getJournalDetails(appName, journalLabel, filters, lineItems = true) {
        if (this.config.FCCS_MOCK_MODE) {
            return { journalLabel, lineItems: [] };
        }
        try {
            let query = '';
            if (filters) {
                const queryParts = [];
                if (filters.scenario)
                    queryParts.push(`"scenario":"${filters.scenario}"`);
                if (filters.year)
                    queryParts.push(`"year":"${filters.year}"`);
                if (filters.period)
                    queryParts.push(`"period":"${filters.period}"`);
                if (queryParts.length > 0) {
                    query = `?q={${queryParts.join(',')}}&lineItems=${lineItems}`;
                }
                else {
                    query = `?lineItems=${lineItems}`;
                }
            }
            else {
                query = `?lineItems=${lineItems}`;
            }
            const response = await this.client.get(`/${appName}/journals/${encodeURIComponent(journalLabel)}${query}${this.getQueryParams(query.length > 0)}`);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to get journal details: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async performJournalAction(appName, journalLabel, action, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { journalLabel, action, status: "Submitted" };
        }
        try {
            const payload = parameters || {};
            const response = await this.client.post(`/${appName}/journals/${encodeURIComponent(journalLabel)}/actions${this.getQueryParams()}`, {
                action,
                ...payload
            });
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to perform journal action ${action}: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async updateJournalPeriod(appName, journalLabel, newPeriod, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { journalLabel, newPeriod, status: "Updated" };
        }
        try {
            const payload = {
                period: newPeriod,
                ...(parameters || {})
            };
            const response = await this.client.put(`/${appName}/journals/${encodeURIComponent(journalLabel)}${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to update journal period: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async importSupplementationData(appName, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { jobId: "701", status: "Submitted", jobType: "ImportSupplementationData" };
        }
        try {
            const payload = {
                jobType: "IMPORTSUPPLEMENTATIONDATA",
                ...parameters
            };
            const response = await this.client.post(`/${appName}/jobs${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to import supplementation data: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async deployFormTemplate(appName, templateName, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { templateName, status: "Deployed" };
        }
        try {
            const payload = {
                templateName,
                ...(parameters || {})
            };
            const response = await this.client.post(`/${appName}/formtemplates/${encodeURIComponent(templateName)}/actions/deploy${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to deploy form template: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async getRestApiVersion() {
        if (this.config.FCCS_MOCK_MODE) {
            return { version: this.config.FCCS_API_VERSION || "v3", apiVersion: "3.0" };
        }
        try {
            // Try to get API version from the base URL or a version endpoint
            // Some FCCS instances expose version info at /rest/version or similar
            const endpoints = [
                '/rest/version',
                '/version',
                '/api/version'
            ];
            let lastError = null;
            for (const endpoint of endpoints) {
                try {
                    const response = await this.client.get(endpoint);
                    if (response.status === 200 && response.data) {
                        return response.data;
                    }
                }
                catch (error) {
                    lastError = error;
                    continue;
                }
            }
            // If no version endpoint found, return configured version
            return {
                version: this.config.FCCS_API_VERSION || "v3",
                note: "Version endpoint not available, using configured version"
            };
        }
        catch (error) {
            // Return configured version as fallback
            return {
                version: this.config.FCCS_API_VERSION || "v3",
                note: "Using configured API version"
            };
        }
    }
    async exportConsolidationRulesets(appName, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { jobId: "301", status: "Submitted", jobType: "ExportRulesets" };
        }
        try {
            // Consolidation ruleset export typically requires rule names
            const payload = parameters || {};
            // Check if rule names are provided
            if (!payload.ruleNames && !payload.rulesetNames) {
                return {
                    status: "Parameter Required",
                    message: "Consolidation ruleset export requires specific rule names or ruleset names.",
                    suggestion: "Provide 'ruleNames' or 'rulesetNames' in parameters. Example: { ruleNames: ['Consolidation', 'Translation'] }",
                    note: "You can find available rulesets in FCCS: Consolidation > Rulesets"
                };
            }
            const response = await this.client.post(`/${appName}/exportConfigConsolRules${this.getQueryParams()}`, payload);
            if (response.status === 404 || response.status === 405) {
                return {
                    status: "Not Available",
                    message: "Consolidation ruleset export endpoint is not available via REST API in this FCCS instance.",
                    suggestion: "Use the FCCS web interface: Consolidation > Rulesets > Export"
                };
            }
            if (response.status === 200 || response.status === 201) {
                return response.data;
            }
            return {
                status: "Error",
                message: `HTTP ${response.status}: ${response.statusText || 'Unknown error'}`,
                data: response.data
            };
        }
        catch (error) {
            const status = error.response?.status;
            if (status === 404 || status === 405) {
                return {
                    status: "Not Available",
                    message: "Consolidation ruleset export endpoint is not available via REST API.",
                    suggestion: "Use the FCCS web interface for ruleset export"
                };
            }
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to export consolidation rulesets: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async importConsolidationRulesets(appName, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { jobId: "302", status: "Submitted", jobType: "ImportRulesets" };
        }
        try {
            const payload = parameters || {};
            const response = await this.client.post(`/${appName}/importConfigConsolRules${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to import consolidation rulesets: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async copyData(appName, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { jobId: "401", status: "Submitted", jobType: "CopyData" };
        }
        try {
            const payload = {
                jobType: "COPYDATA",
                ...parameters
            };
            const response = await this.client.post(`/${appName}/jobs${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to copy data: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async clearData(appName, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { jobId: "402", status: "Submitted", jobType: "ClearData" };
        }
        try {
            const payload = {
                jobType: "CLEARDATA",
                ...parameters
            };
            const response = await this.client.post(`/${appName}/jobs${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to clear data: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async validateMetadata(appName, logFileName) {
        if (this.config.FCCS_MOCK_MODE) {
            return { status: "Completed", validationResults: [] };
        }
        try {
            const query = logFileName ? `?logFileName=${encodeURIComponent(logFileName)}` : '';
            const response = await this.client.post(`/${appName}/validatemetadata${query}${this.getQueryParams(query.length > 0)}`, {});
            if (response.status === 404 || response.status === 405) {
                return {
                    status: "Not Available",
                    message: "Metadata validation endpoint is not available via REST API in this FCCS instance. Use the FCCS web interface for metadata validation.",
                    note: "This endpoint may require specific permissions or may not be exposed via REST API"
                };
            }
            if (response.status === 200 || response.status === 201) {
                return response.data;
            }
            return {
                status: "Error",
                message: `HTTP ${response.status}: ${response.statusText || 'Unknown error'}`,
                data: response.data
            };
        }
        catch (error) {
            const status = error.response?.status;
            if (status === 404 || status === 405) {
                return {
                    status: "Not Available",
                    message: "Metadata validation endpoint is not available via REST API in this FCCS instance.",
                    suggestion: "Use the FCCS web interface: Application > Validate Metadata"
                };
            }
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to validate metadata: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async generateIntercompanyMatchingReport(appName, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { jobId: "501", status: "Submitted", jobType: "IntercompanyMatching" };
        }
        try {
            const payload = {
                jobType: "INTERCOMPANYMATCHING",
                ...parameters
            };
            const response = await this.client.post(`/${appName}/jobs${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to generate intercompany matching report: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async exportJournals(appName, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { jobId: "601", status: "Submitted", jobType: "ExportJournals" };
        }
        try {
            const payload = {
                jobType: "EXPORTJOURNALS",
                ...parameters
            };
            const response = await this.client.post(`/${appName}/jobs${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to export journals: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async importJournals(appName, parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return { jobId: "602", status: "Submitted", jobType: "ImportJournals" };
        }
        try {
            const payload = {
                jobType: "IMPORTJOURNALS",
                ...parameters
            };
            const response = await this.client.post(`/${appName}/jobs${this.getQueryParams()}`, payload);
            return response.data;
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.message;
            throw new Error(`Failed to import journals: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    // FCM Report Generation
    // Reference: https://docs.oracle.com/en/cloud/saas/enterprise-performance-management-common/prest/fccstrcs_rest_generate_reports.html
    async generateReport(parameters) {
        if (this.config.FCCS_MOCK_MODE) {
            return {
                type: parameters.module || 'FCM',
                status: parameters.runAsync ? -1 : 0,
                details: parameters.runAsync ? 'In Process' : `${parameters.reportName}.${parameters.format?.toLowerCase() || 'pdf'}`,
                links: []
            };
        }
        try {
            const payload = {
                groupName: parameters.groupName,
                reportName: parameters.reportName,
                ...(parameters.generatedReportFileName && { generatedReportFileName: parameters.generatedReportFileName }),
                ...(parameters.parameters && { parameters: parameters.parameters }),
                format: parameters.format || 'PDF',
                module: parameters.module || 'FCM',
                ...(parameters.emails && { emails: parameters.emails }),
                runAsync: parameters.runAsync !== undefined ? parameters.runAsync : false
            };
            const response = await this.fcmClient.post('/report', payload);
            if (response.status === 200 || response.status === 201) {
                return response.data;
            }
            return {
                status: 'Error',
                message: `HTTP ${response.status}: ${response.statusText || 'Unknown error'}`,
                data: response.data
            };
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.response?.data?.details || error.message;
            throw new Error(`Failed to generate report: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async getReportJobStatus(jobId, type = 'FCCS') {
        if (this.config.FCCS_MOCK_MODE) {
            return {
                jobId,
                status: 'Completed',
                details: 'Report generation completed'
            };
        }
        try {
            const response = await this.fcmClient.get(`/report/job/${type}/${jobId}`);
            if (response.status === 200) {
                return response.data;
            }
            return {
                status: 'Error',
                message: `HTTP ${response.status}: ${response.statusText || 'Unknown error'}`,
                data: response.data
            };
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.response?.data?.details || error.message;
            throw new Error(`Failed to get report job status: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
    async exportDataSlice(appName, cubeName, gridDefinition) {
        if (this.config.FCCS_MOCK_MODE) {
            return {
                pov: ["Year", "Scenario"],
                columns: [{ "2024": ["Jan"] }],
                rows: [{ "headers": ["Net Income"], "data": [1000] }]
            };
        }
        try {
            // Standard FCCS cube names: "Consol" or "Rates"
            // Use provided cubeName or default to "Consol"
            // Note: Use 'plantypes' endpoint as per documentation
            const dbName = cubeName || "Consol";
            const payload = {
                gridDefinition: gridDefinition
            };
            // Endpoint structure: /HyperionPlanning/rest/{version}/applications/{app}/plantypes/{cube}/exportdataslice
            const response = await this.client.post(`/${appName}/plantypes/${dbName}/exportdataslice${this.getQueryParams()}`, payload);
            if (response.status === 200 || response.status === 201) {
                return response.data;
            }
            return {
                status: "Error",
                message: `HTTP ${response.status}: ${response.statusText || 'Unknown error'}`,
                data: response.data
            };
        }
        catch (error) {
            const status = error.response?.status;
            const errorMessage = error.response?.data?.message || error.response?.data?.details || error.message;
            if (status === 404) {
                throw new Error(`Failed to export data slice. Endpoint not found (404). Ensure the cube name '${cubeName || "Consol"}' is correct.`);
            }
            throw new Error(`Failed to export data slice: ${errorMessage} (Status: ${status || 'N/A'})`);
        }
    }
}
