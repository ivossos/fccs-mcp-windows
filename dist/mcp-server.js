import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { CallToolRequestSchema, ListToolsRequestSchema, } from "@modelcontextprotocol/sdk/types.js";
import { FccsClient } from "./fccs.js";
import { KenshoMockService } from "./services/kenshoMock.js";
import { FinancialAnalyzer } from "./analysis/financialAnalyzer.js";
import { MemoGenerator } from "./reporting/memoGenerator.js";
import { enhanceMembersWithMetadata, buildMembersFromCSV } from "./utils/accountMetadataParser.js";
import * as path from 'path';
export async function createMcpServer(config) {
    const fccsClient = new FccsClient(config);
    // We need to determine the application name. 
    // For simplicity, we'll fetch it on startup or lazily.
    // Let's try to fetch it on startup.
    let appName = null;
    try {
        console.error("Connecting to FCCS to retrieve application info...");
        const apps = await fccsClient.getApplications();
        if (apps && apps.items && apps.items.length > 0) {
            appName = apps.items[0].name;
            console.error(`Connected to FCCS Application: ${appName}`);
        }
        else {
            console.error("No applications found or failed to retrieve application list.");
        }
    }
    catch (error) {
        console.error(`Initialization warning: Could not connect to FCCS: ${error.message}`);
        console.error("Ensure credentials are correct in .env file.");
    }
    const server = new Server({
        name: "gt33ttt3",
        version: "0.1.0",
    }, {
        capabilities: {
            tools: {},
        },
    });
    server.setRequestHandler(ListToolsRequestSchema, async () => {
        const tools = [
            {
                name: "get_application_info",
                description: "Get information about the FCCS application / Obter informações sobre a aplicação FCCS",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "list_jobs",
                description: "List recent jobs in the FCCS application / Listar jobs recentes na aplicação FCCS",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "get_job_status",
                description: "Get the status of a specific job / Obter o status de um job específico",
                inputSchema: {
                    type: "object",
                    properties: {
                        jobId: {
                            type: "string",
                            description: "The ID of the job to check / O ID do job para verificar",
                        },
                    },
                    required: ["jobId"],
                },
            },
            {
                name: "run_business_rule",
                description: "Run a business rule (e.g., Consolidation) / Executar regra de negócio (ex: Consolidação)",
                inputSchema: {
                    type: "object",
                    properties: {
                        ruleName: {
                            type: "string",
                            description: "The name of the business rule to run / Nome da regra de negócio para executar",
                        },
                        parameters: {
                            type: "object",
                            description: "Optional parameters for the rule / Parâmetros opcionais para a regra",
                        },
                    },
                    required: ["ruleName"],
                },
            },
            {
                name: "get_dimensions",
                description: "Get list of dimensions in the application / Obter lista de dimensões na aplicação",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "get_members",
                description: "Get members of a specific dimension / Obter membros de uma dimensão específica. NOTE: This may not be available via REST API in all FCCS instances. Use FCCS web interface as alternative.",
                inputSchema: {
                    type: "object",
                    properties: {
                        dimensionName: {
                            type: "string",
                            description: "The name of the dimension / Nome da dimensão",
                        },
                    },
                    required: ["dimensionName"],
                },
            },
            {
                name: "get_dimension_hierarchy",
                description: "Build a parent-child hierarchy for a dimension using the Planning REST members endpoint / Construir hierarquia pai-filho de uma dimensão usando o endpoint de membros do Planning.",
                inputSchema: {
                    type: "object",
                    properties: {
                        dimensionName: {
                            type: "string",
                            description: "Dimension to explore / Dimensão para explorar",
                        },
                        memberName: {
                            type: "string",
                            description: "Start from a specific member (optional) / Iniciar de um membro específico (opcional)",
                        },
                        depth: {
                            type: "number",
                            description: "Depth limit for the hierarchy (default: 5) / Profundidade máxima da hierarquia (padrão: 5)",
                        },
                        includeMetadata: {
                            type: "boolean",
                            description: "Include raw metadata for each node / Incluir metadados brutos por nó",
                        },
                    },
                    required: ["dimensionName"],
                },
            },
            {
                name: "run_data_rule",
                description: "Run a Data Management load rule / Executar regra de carga do Data Management",
                inputSchema: {
                    type: "object",
                    properties: {
                        ruleName: {
                            type: "string",
                            description: "The name of the data load rule / Nome da regra de carga de dados",
                        },
                        startPeriod: {
                            type: "string",
                            description: "Start period (e.g., 'Jan-23') / Período inicial (ex: 'Jan-23')",
                        },
                        endPeriod: {
                            type: "string",
                            description: "End period (e.g., 'Jan-23') / Período final (ex: 'Jan-23')",
                        },
                        importMode: {
                            type: "string",
                            description: "Import mode (default: REPLACE) / Modo de importação (padrão: REPLACE)",
                        },
                        exportMode: {
                            type: "string",
                            description: "Export mode (default: STORE_DATA) / Modo de exportação (padrão: STORE_DATA)",
                        },
                    },
                    required: ["ruleName", "startPeriod", "endPeriod"],
                },
            },
            {
                name: "generate_investment_memo",
                description: "Generate a 2-page investment memo (Word doc) with financial analysis / Gerar memorando de investimento (Word) com análise financeira",
                inputSchema: {
                    type: "object",
                    properties: {
                        ticker: {
                            type: "string",
                            description: "Company ticker symbol (e.g., 'TECH') / Símbolo ticker da empresa (ex: 'TECH')",
                        },
                    },
                    required: ["ticker"],
                },
            },
            // FCCS-Specific Tools based on Oracle REST API Documentation
            {
                name: "get_journals",
                description: "Retrieve consolidation journals with optional filters / Obter diários de consolidação com filtros opcionais",
                inputSchema: {
                    type: "object",
                    properties: {
                        scenario: { type: "string", description: "Filter by scenario / Filtrar por cenário" },
                        year: { type: "string", description: "Filter by year / Filtrar por ano" },
                        period: { type: "string", description: "Filter by period / Filtrar por período" },
                        status: { type: "string", description: "Filter by status / Filtrar por status" },
                        offset: { type: "number", description: "Offset for pagination (default: 0) / Deslocamento para paginação" },
                        limit: { type: "number", description: "Limit results (default: 100) / Limitar resultados" },
                    },
                },
            },
            {
                name: "get_journal_details",
                description: "Get detailed information about a specific journal / Obter informações detalhadas de um diário específico",
                inputSchema: {
                    type: "object",
                    properties: {
                        journalLabel: {
                            type: "string",
                            description: "The journal label / Etiqueta do diário",
                        },
                        scenario: { type: "string", description: "Filter by scenario / Filtrar por cenário" },
                        year: { type: "string", description: "Filter by year / Filtrar por ano" },
                        period: { type: "string", description: "Filter by period / Filtrar por período" },
                        lineItems: { type: "boolean", description: "Include line items (default: true) / Incluir itens de linha" },
                    },
                    required: ["journalLabel"],
                },
            },
            {
                name: "perform_journal_action",
                description: "Perform an action on a journal (approve, reject, post, etc.) / Executar ação em um diário (aprovar, rejeitar, lançar, etc.)",
                inputSchema: {
                    type: "object",
                    properties: {
                        journalLabel: {
                            type: "string",
                            description: "The journal label / Etiqueta do diário",
                        },
                        action: {
                            type: "string",
                            description: "Action to perform (approve, reject, post, etc.) / Ação a executar",
                        },
                        parameters: {
                            type: "object",
                            description: "Additional parameters for the action / Parâmetros adicionais para a ação",
                        },
                    },
                    required: ["journalLabel", "action"],
                },
            },
            {
                name: "export_consolidation_rulesets",
                description: "Export configurable consolidation rulesets / Exportar regras de consolidação configuráveis",
                inputSchema: {
                    type: "object",
                    properties: {
                        parameters: {
                            type: "object",
                            description: "Export parameters / Parâmetros de exportação",
                        },
                    },
                },
            },
            {
                name: "import_consolidation_rulesets",
                description: "Import configurable consolidation rulesets / Importar regras de consolidação configuráveis",
                inputSchema: {
                    type: "object",
                    properties: {
                        parameters: {
                            type: "object",
                            description: "Import parameters / Parâmetros de importação",
                        },
                    },
                },
            },
            {
                name: "copy_data",
                description: "Copy data between scenarios, years, or periods / Copiar dados entre cenários, anos ou períodos",
                inputSchema: {
                    type: "object",
                    properties: {
                        fromScenario: { type: "string", description: "Source scenario / Cenário de origem" },
                        toScenario: { type: "string", description: "Target scenario / Cenário de destino" },
                        fromYear: { type: "string", description: "Source year / Ano de origem" },
                        toYear: { type: "string", description: "Target year / Ano de destino" },
                        fromPeriod: { type: "string", description: "Source period / Período de origem" },
                        toPeriod: { type: "string", description: "Target period / Período de destino" },
                    },
                },
            },
            {
                name: "clear_data",
                description: "Clear data for specified scenario, year, and period / Limpar dados para cenário, ano e período especificados",
                inputSchema: {
                    type: "object",
                    properties: {
                        scenario: { type: "string", description: "Scenario to clear / Cenário para limpar" },
                        year: { type: "string", description: "Year to clear / Ano para limpar" },
                        period: { type: "string", description: "Period to clear / Período para limpar" },
                    },
                },
            },
            {
                name: "validate_metadata",
                description: "Validate application metadata / Validar metadados da aplicação",
                inputSchema: {
                    type: "object",
                    properties: {
                        logFileName: {
                            type: "string",
                            description: "Optional log file name for results / Nome opcional do arquivo de log para resultados",
                        },
                    },
                },
            },
            {
                name: "generate_intercompany_matching_report",
                description: "Generate intercompany matching report / Gerar relatório de correspondência intercompanhia",
                inputSchema: {
                    type: "object",
                    properties: {
                        parameters: {
                            type: "object",
                            description: "Report parameters (scenario, year, period, etc.) / Parâmetros do relatório",
                        },
                    },
                },
            },
            {
                name: "export_journals",
                description: "Export consolidation journals / Exportar diários de consolidação",
                inputSchema: {
                    type: "object",
                    properties: {
                        parameters: {
                            type: "object",
                            description: "Export parameters (scenario, year, period, etc.) / Parâmetros de exportação",
                        },
                    },
                },
            },
            {
                name: "import_journals",
                description: "Import consolidation journals / Importar diários de consolidação",
                inputSchema: {
                    type: "object",
                    properties: {
                        parameters: {
                            type: "object",
                            description: "Import parameters / Parâmetros de importação",
                        },
                    },
                },
            },
            {
                name: "generate_report",
                description: "Generate FCCS report (Task Manager, Supplemental Data, Enterprise Journal) / Gerar relatório FCCS",
                inputSchema: {
                    type: "object",
                    properties: {
                        groupName: {
                            type: "string",
                            description: "Group name the report is associated with (e.g., 'Task Manager') / Nome do grupo associado ao relatório",
                        },
                        reportName: {
                            type: "string",
                            description: "Name of the report to generate / Nome do relatório para gerar",
                        },
                        generatedReportFileName: {
                            type: "string",
                            description: "User-specified name for the generated report / Nome especificado pelo usuário para o relatório gerado",
                        },
                        parameters: {
                            type: "object",
                            description: "Report-specific parameters (Schedule, Period, etc.) / Parâmetros específicos do relatório",
                        },
                        format: {
                            type: "string",
                            enum: ["HTML", "PDF", "XLSX", "CSV"],
                            description: "Report format (default: PDF) / Formato do relatório",
                        },
                        module: {
                            type: "string",
                            enum: ["FCM", "SDM"],
                            description: "Module: FCM (Task Manager) or SDM (Supplemental Data Manager) / Módulo: FCM ou SDM",
                        },
                        emails: {
                            type: "string",
                            description: "Comma-separated email addresses to receive the report / Endereços de email separados por vírgula",
                        },
                        runAsync: {
                            type: "boolean",
                            description: "Run asynchronously (recommended for larger reports) / Executar assincronamente",
                        },
                    },
                    required: ["groupName", "reportName"],
                },
            },
            {
                name: "get_report_job_status",
                description: "Get status of an asynchronously running report job / Obter status de um job de relatório assíncrono",
                inputSchema: {
                    type: "object",
                    properties: {
                        jobId: {
                            type: "string",
                            description: "Job ID from async report generation / ID do job da geração assíncrona",
                        },
                        type: {
                            type: "string",
                            enum: ["FCCS", "SDM"],
                            description: "Report type: FCCS or SDM (default: FCCS) / Tipo de relatório",
                        },
                    },
                    required: ["jobId"],
                },
            },
            // Additional FCCS REST API endpoints from Oracle documentation
            {
                name: "update_journal_period",
                description: "Update the period of a journal / Atualizar o período de um diário",
                inputSchema: {
                    type: "object",
                    properties: {
                        journalLabel: {
                            type: "string",
                            description: "The journal label / Etiqueta do diário",
                        },
                        newPeriod: {
                            type: "string",
                            description: "New period to set / Novo período para definir",
                        },
                        parameters: {
                            type: "object",
                            description: "Additional parameters / Parâmetros adicionais",
                        },
                    },
                    required: ["journalLabel", "newPeriod"],
                },
            },
            {
                name: "import_supplementation_data",
                description: "Import supplementation data / Importar dados de suplementação",
                inputSchema: {
                    type: "object",
                    properties: {
                        parameters: {
                            type: "object",
                            description: "Import parameters (period, year, scenario, etc.) / Parâmetros de importação",
                        },
                    },
                },
            },
            {
                name: "deploy_form_template",
                description: "Deploy a form template / Implantar um template de formulário",
                inputSchema: {
                    type: "object",
                    properties: {
                        templateName: {
                            type: "string",
                            description: "Name of the form template to deploy / Nome do template de formulário",
                        },
                        parameters: {
                            type: "object",
                            description: "Deployment parameters / Parâmetros de implantação",
                        },
                    },
                    required: ["templateName"],
                },
            },
            {
                name: "get_rest_api_version",
                description: "Get the REST API version / Obter a versão da API REST",
                inputSchema: {
                    type: "object",
                    properties: {},
                },
            },
            {
                name: "export_data_slice",
                description: "Export a specific data slice (grid) from the application. Use this instead of MDX queries for retrieving data. / Exportar um slice de dados (grid) específico. Use isso em vez de queries MDX para recuperar dados.",
                inputSchema: {
                    type: "object",
                    properties: {
                        cubeName: {
                            type: "string",
                            description: "The name of the cube (default: 'Consol') / Nome do cubo (padrão: 'Consol')",
                            default: "Consol",
                        },
                        gridDefinition: {
                            type: "object",
                            description: "The data grid definition",
                            properties: {
                                suppressMissingBlocks: { type: "boolean" },
                                pov: {
                                    type: "object",
                                    properties: {
                                        members: {
                                            type: "array",
                                            items: { type: "array", items: { type: "string" } }
                                        }
                                    },
                                    required: ["members"],
                                    description: "Background dimensions (Page axis). Must be an object with a 'members' array."
                                },
                                columns: {
                                    type: "array",
                                    items: {
                                        type: "object",
                                        properties: {
                                            members: {
                                                type: "array",
                                                items: { type: "array", items: { type: "string" } }
                                            }
                                        },
                                        required: ["members"]
                                    },
                                    description: "Column dimensions (e.g. Period). Must be an array of objects."
                                },
                                rows: {
                                    type: "array",
                                    items: {
                                        type: "object",
                                        properties: {
                                            members: {
                                                type: "array",
                                                items: { type: "array", items: { type: "string" } }
                                            }
                                        },
                                        required: ["members"]
                                    },
                                    description: "Row dimensions (e.g. Account). Must be an array of objects."
                                }
                            },
                            required: ["pov", "columns", "rows"]
                        },
                    },
                    required: ["gridDefinition"],
                },
            },
            {
                name: "smart_retrieve",
                description: "Smart data retrieval tool that handles the complex 14-dimension requirements automatically. Use this for simple queries like 'Get Net Income'. Defaults to Total Geography if Entity not specified. / Ferramenta de recuperação inteligente que lida automaticamente com os requisitos de 14 dimensões.",
                inputSchema: {
                    type: "object",
                    properties: {
                        account: {
                            type: "string",
                            description: "The Account member (e.g., 'FCCS_Net Income').",
                        },
                        entity: {
                            type: "string",
                            description: "The Entity member (default: 'FCCS_Total Geography').",
                            default: "FCCS_Total Geography"
                        },
                        period: {
                            type: "string",
                            description: "The Period member (default: 'Jan').",
                            default: "Jan"
                        },
                        years: {
                            type: "string",
                            description: "The Years member (default: 'FY24').",
                            default: "FY24"
                        },
                        scenario: {
                            type: "string",
                            description: "The Scenario member (default: 'Actual').",
                            default: "Actual"
                        }
                    },
                    required: ["account"],
                },
            },
        ];
        return { tools };
    });
    // Create tool handler function that can be used both by MCP server and direct HTTP calls
    const toolHandler = async (request) => {
        try {
            if (!appName) {
                // Try to fetch again if not set
                try {
                    const apps = await fccsClient.getApplications();
                    if (apps && apps.items && apps.items.length > 0) {
                        appName = apps.items[0].name;
                    }
                    else {
                        throw new Error("No application found.");
                    }
                }
                catch (e) {
                    throw new Error("FCCS Application Name not determined. Check connection.");
                }
            }
            // appName is guaranteed to be string here or we threw error
            const currentAppName = appName;
            switch (request.params.name) {
                case "get_application_info": {
                    const apps = await fccsClient.getApplications();
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(apps, null, 2),
                            },
                        ],
                    };
                }
                case "list_jobs": {
                    const jobs = await fccsClient.listJobs(currentAppName);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(jobs, null, 2),
                            },
                        ],
                    };
                }
                case "get_job_status": {
                    const { jobId } = request.params.arguments;
                    const status = await fccsClient.getJobStatus(currentAppName, jobId);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(status, null, 2),
                            },
                        ],
                    };
                }
                case "run_business_rule": {
                    const { ruleName, parameters } = request.params.arguments;
                    const result = await fccsClient.runBusinessRule(currentAppName, ruleName, parameters);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "get_dimensions": {
                    const result = await fccsClient.getDimensions(currentAppName);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "get_members": {
                    const { dimensionName } = request.params.arguments;
                    const normalizedDimension = dimensionName.toLowerCase();
                    let result;
                    let useCSVFallback = false;
                    // Try API first, but fall back to CSV for Account/Entity if API fails
                    try {
                        result = await fccsClient.getMembers(currentAppName, dimensionName);
                        // Check if result is empty or has no items
                        if (!result || !result.items || (Array.isArray(result.items) && result.items.length === 0)) {
                            useCSVFallback = (normalizedDimension === "account" || normalizedDimension === "entity");
                        }
                    }
                    catch (error) {
                        // API failed, use CSV fallback for Account/Entity
                        if (normalizedDimension === "account" || normalizedDimension === "entity") {
                            useCSVFallback = true;
                        }
                        else {
                            // Re-throw error for other dimensions
                            throw error;
                        }
                    }
                    // Use CSV fallback if API failed or returned empty
                    if (useCSVFallback) {
                        let metadataFilePath;
                        if (normalizedDimension === "account") {
                            metadataFilePath = path.join(process.cwd(), 'Ravi_ExportedMetadata_Account.csv');
                        }
                        else {
                            metadataFilePath = path.join(process.cwd(), 'Ravi_ExportedMetadata_Entity.csv');
                        }
                        result = buildMembersFromCSV(dimensionName, metadataFilePath);
                    }
                    else {
                        // Enhance with metadata from CSV file for Account or Entity dimensions
                        if (normalizedDimension === "account" || normalizedDimension === "entity") {
                            let metadataFilePath;
                            if (normalizedDimension === "account") {
                                metadataFilePath = path.join(process.cwd(), 'Ravi_ExportedMetadata_Account.csv');
                            }
                            else {
                                metadataFilePath = path.join(process.cwd(), 'Ravi_ExportedMetadata_Entity.csv');
                            }
                            result = enhanceMembersWithMetadata(result, dimensionName, metadataFilePath);
                        }
                    }
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "get_dimension_hierarchy": {
                    const { dimensionName, memberName, depth, includeMetadata } = request.params.arguments;
                    const normalizedDimension = dimensionName.toLowerCase();
                    let result;
                    let useCSVFallback = false;
                    // Try API first, but fall back to CSV for Account/Entity if API fails
                    try {
                        result = await fccsClient.getDimensionHierarchy(currentAppName, dimensionName, {
                            memberName,
                            depth,
                            includeMetadata: true, // Always include metadata when using CSV
                        });
                        // Check if hierarchy is empty
                        if (!result || !result.hierarchy || (Array.isArray(result.hierarchy) && result.hierarchy.length === 0)) {
                            useCSVFallback = (normalizedDimension === "account" || normalizedDimension === "entity");
                        }
                    }
                    catch (error) {
                        // API failed, use CSV fallback for Account/Entity
                        if (normalizedDimension === "account" || normalizedDimension === "entity") {
                            useCSVFallback = true;
                        }
                        else {
                            // Re-throw error for other dimensions
                            throw error;
                        }
                    }
                    // Use CSV fallback if API failed or returned empty
                    if (useCSVFallback) {
                        let metadataFilePath;
                        if (normalizedDimension === "account") {
                            metadataFilePath = path.join(process.cwd(), 'Ravi_ExportedMetadata_Account.csv');
                        }
                        else {
                            metadataFilePath = path.join(process.cwd(), 'Ravi_ExportedMetadata_Entity.csv');
                        }
                        // Build members from CSV
                        const csvMembers = buildMembersFromCSV(dimensionName, metadataFilePath);
                        // Build hierarchy from CSV members
                        if (csvMembers.items && csvMembers.items.length > 0) {
                            // Use the existing hierarchy building logic from getDimensionHierarchy
                            // but with CSV data
                            const memberItems = csvMembers.items;
                            const nodeMap = new Map();
                            for (const member of memberItems) {
                                const name = member.name || member.id || member.member;
                                if (!name || nodeMap.has(name)) {
                                    continue;
                                }
                                const entry = {
                                    node: {
                                        name,
                                        description: member.description || member.alias,
                                        alias: member.alias,
                                        ...(includeMetadata ? { metadata: member.metadata || member } : {}),
                                        children: [],
                                    },
                                    parentName: member.parent || member.metadata?.parent || null,
                                };
                                nodeMap.set(name, entry);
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
                            // Filter by memberName if specified
                            let finalHierarchy = rootNodes;
                            if (memberName) {
                                const findNode = (targetName, nodes) => {
                                    for (const node of nodes) {
                                        if (node.name === targetName || node.name.toLowerCase() === targetName.toLowerCase()) {
                                            return node;
                                        }
                                        const found = findNode(targetName, node.children);
                                        if (found)
                                            return found;
                                    }
                                    return null;
                                };
                                const targetNode = findNode(memberName, rootNodes);
                                if (targetNode) {
                                    finalHierarchy = [targetNode];
                                }
                                else {
                                    finalHierarchy = [];
                                }
                            }
                            result = {
                                dimension: dimensionName,
                                requestedMember: memberName || null,
                                depth: depth || 5,
                                hierarchy: finalHierarchy,
                                metadataSource: csvMembers.metadataSource,
                                metadataCount: csvMembers.metadataCount,
                                note: "Hierarchy built from CSV metadata file (API endpoint not available)"
                            };
                        }
                        else {
                            result = {
                                dimension: dimensionName,
                                requestedMember: memberName || null,
                                depth: depth || 5,
                                hierarchy: [],
                                note: "No members found in CSV file for this dimension."
                            };
                        }
                    }
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "run_data_rule": {
                    const { ruleName, startPeriod, endPeriod, importMode, exportMode } = request.params.arguments;
                    const result = await fccsClient.runDataRule(currentAppName, ruleName, startPeriod, endPeriod, importMode, exportMode);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "generate_investment_memo": {
                    const { ticker } = request.params.arguments;
                    const kensho = new KenshoMockService();
                    const analyzer = new FinancialAnalyzer();
                    const generator = new MemoGenerator();
                    // 1. Gather Data
                    const profile = await kensho.getCompanyProfile(ticker);
                    const financials = await kensho.getFinancials(ticker);
                    const competitors = await kensho.getCompetitors(ticker);
                    const relationships = await kensho.getRelationships(ticker);
                    if (financials.length < 2) {
                        throw new Error("Insufficient financial data for analysis.");
                    }
                    // 2. Analyze
                    const analysisResult = analyzer.analyze(profile, financials, competitors, relationships);
                    // 3. Generate Report
                    const filename = `${ticker}_Investment_Memo.docx`;
                    const outputPath = path.resolve(process.cwd(), filename);
                    await generator.generate(analysisResult, outputPath);
                    return {
                        content: [
                            {
                                type: "text",
                                text: `Investment Memo generated successfully: ${outputPath}`,
                            },
                        ],
                    };
                }
                // FCCS-Specific Tools
                case "get_journals": {
                    const args = request.params.arguments;
                    const result = await fccsClient.getJournals(currentAppName, {
                        scenario: args.scenario,
                        year: args.year,
                        period: args.period,
                        status: args.status,
                    }, args.offset || 0, args.limit || 100);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "get_journal_details": {
                    const { journalLabel, scenario, year, period, lineItems } = request.params.arguments;
                    const result = await fccsClient.getJournalDetails(currentAppName, journalLabel, { scenario, year, period }, lineItems !== false);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "perform_journal_action": {
                    const { journalLabel, action, parameters } = request.params.arguments;
                    const result = await fccsClient.performJournalAction(currentAppName, journalLabel, action, parameters);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "export_consolidation_rulesets": {
                    const { parameters } = request.params.arguments;
                    const result = await fccsClient.exportConsolidationRulesets(currentAppName, parameters);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "import_consolidation_rulesets": {
                    const { parameters } = request.params.arguments;
                    const result = await fccsClient.importConsolidationRulesets(currentAppName, parameters);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "copy_data": {
                    const params = request.params.arguments;
                    const result = await fccsClient.copyData(currentAppName, params);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "clear_data": {
                    const { scenario, year, period, ...otherParams } = request.params.arguments;
                    const result = await fccsClient.clearData(currentAppName, { scenario, year, period, ...otherParams });
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "validate_metadata": {
                    const { logFileName } = request.params.arguments;
                    const result = await fccsClient.validateMetadata(currentAppName, logFileName);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "export_data_slice": {
                    const { cubeName, gridDefinition } = request.params.arguments;
                    // Default to "Consol" if cubeName not provided
                    const dbName = cubeName || "Consol";
                    const result = await fccsClient.exportDataSlice(currentAppName, dbName, gridDefinition);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "smart_retrieve": {
                    const { account, entity = "FCCS_Total Geography", period = "Jan", years = "FY24", scenario = "Actual" } = request.params.arguments;
                    // Construct the full gridDefinition with hardcoded defaults for the 14 dimensions
                    const gridDefinition = {
                        suppressMissingBlocks: true,
                        pov: {
                            members: [
                                [years],
                                [scenario],
                                ["FCCS_YTD"], // View
                                ["FCCS_Entity Total"], // Consolidation
                                ["FCCS_Intercompany Top"], // ICP
                                ["FCCS_Total Data Source"], // Data Source
                                ["FCCS_Mvmts_Total"], // Movement
                                [entity], // Entity (User provided)
                                ["Entity Currency"], // Currency
                                ["Total Custom 3"], // Custom 3
                                ["Total Region"], // Region
                                ["Total Venturi Entity"], // Venturi Entity
                                ["Total Custom 4"] // Custom 4
                            ]
                        },
                        columns: [
                            {
                                members: [
                                    [period] // Period (User provided or default)
                                ]
                            }
                        ],
                        rows: [
                            {
                                members: [
                                    [account] // Account (User provided)
                                ]
                            }
                        ]
                    };
                    // Call the existing exportDataSlice method
                    // Default to "Consol" cube
                    const result = await fccsClient.exportDataSlice(currentAppName, "Consol", gridDefinition);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "generate_intercompany_matching_report": {
                    const { parameters } = request.params.arguments;
                    const result = await fccsClient.generateIntercompanyMatchingReport(currentAppName, parameters || {});
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "export_journals": {
                    const { parameters } = request.params.arguments;
                    const result = await fccsClient.exportJournals(currentAppName, parameters || {});
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "import_journals": {
                    const { parameters } = request.params.arguments;
                    const result = await fccsClient.importJournals(currentAppName, parameters || {});
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "generate_report": {
                    const params = request.params.arguments;
                    const result = await fccsClient.generateReport(params);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "get_report_job_status": {
                    const { jobId, type } = request.params.arguments;
                    const result = await fccsClient.getReportJobStatus(jobId, type || 'FCCS');
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "update_journal_period": {
                    const { journalLabel, newPeriod, parameters } = request.params.arguments;
                    const result = await fccsClient.updateJournalPeriod(currentAppName, journalLabel, newPeriod, parameters);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "import_supplementation_data": {
                    const { parameters } = request.params.arguments;
                    const result = await fccsClient.importSupplementationData(currentAppName, parameters || {});
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "deploy_form_template": {
                    const { templateName, parameters } = request.params.arguments;
                    const result = await fccsClient.deployFormTemplate(currentAppName, templateName, parameters);
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                case "get_rest_api_version": {
                    const result = await fccsClient.getRestApiVersion();
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify(result, null, 2),
                            },
                        ],
                    };
                }
                default:
                    throw new Error(`Unknown tool: ${request.params.name}`);
            }
        }
        catch (error) {
            // Log error for debugging
            console.error(`Error in tool handler for ${request.params.name}:`, error);
            // Return error in MCP format
            const errorMessage = error.message || error.toString() || "Unknown error";
            const errorDetails = error.response?.data
                ? JSON.stringify(error.response.data, null, 2)
                : error.stack || "";
            // Format a helpful error message
            let fullErrorMessage = errorMessage;
            if (error.response) {
                fullErrorMessage += ` (HTTP ${error.response.status || 'unknown'})`;
                if (error.response.statusText) {
                    fullErrorMessage += `: ${error.response.statusText}`;
                }
            }
            throw new Error(fullErrorMessage + (errorDetails ? `\nDetails: ${errorDetails}` : ""));
        }
    };
    // Register the handler with the MCP server
    server.setRequestHandler(CallToolRequestSchema, toolHandler);
    // Export the tool handler for direct HTTP calls
    server.toolHandler = toolHandler;
    return server;
}
