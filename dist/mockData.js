export const MOCK_APPLICATIONS = {
    items: [
        {
            name: "Delphi_app",
            type: "FCCS",
            description: "Mock Application for Testing"
        }
    ]
};
export const MOCK_JOBS = {
    items: [
        {
            jobId: "101",
            jobName: "Consolidate",
            status: "Completed",
            startTime: "2023-10-27T10:00:00Z",
            endTime: "2023-10-27T10:05:00Z"
        },
        {
            jobId: "102",
            jobName: "Data Import",
            status: "Running",
            startTime: "2023-10-27T11:00:00Z"
        }
    ]
};
export const MOCK_JOB_STATUS = {
    "101": {
        jobId: "101",
        jobName: "Consolidate",
        status: "Success",
        details: "Rule executed successfully",
        log: "Rule 'Consolidation' completed in 2s."
    },
    "102": {
        jobId: "102",
        jobName: "Data Import",
        status: "Running",
        details: "Importing data..."
    }
};
export const MOCK_RULE_RESULT = {
    jobId: "103",
    jobName: "Business Rule",
    status: "Submitted",
    details: "Rule submitted for processing."
};
export const MOCK_MDX_RESULT = {
    metadata: {
        columns: ["Jan", "Feb", "Mar"],
        rows: ["Sales", "COGS"]
    },
    data: [
        [100, 110, 120],
        [40, 45, 50]
    ]
};
export const MOCK_DIMENSIONS = {
    items: [
        { name: "Account", type: "Account" },
        { name: "Entity", type: "Entity" },
        { name: "Period", type: "Time" },
        { name: "Scenario", type: "Scenario" },
        { name: "Version", type: "Version" },
        { name: "Years", type: "Time" }
    ]
};
export const MOCK_MEMBERS = {
    items: [
        { name: "NetIncome", description: "Net Income", parent: "Root" },
        { name: "Revenue", description: "Total Revenue", parent: "NetIncome" },
        { name: "Expenses", description: "Total Expenses", parent: "NetIncome" }
    ]
};
export const MOCK_DATA_RULE_RESULT = {
    jobId: "201",
    jobName: "Import Data",
    status: "Submitted",
    details: "Data load rule submitted successfully."
};
