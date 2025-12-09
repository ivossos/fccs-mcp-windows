export class KenshoMockService {
    async getCompanyProfile(ticker) {
        // Mock data for "TechCorp" (simulating the user's target company)
        if (ticker === "TECH") {
            return {
                ticker: "TECH",
                name: "TechCorp",
                description: "A leading provider of cloud solutions and enterprise software.",
                segments: [
                    { name: "Cloud Services", revenue: 5000, growth: 0.25 },
                    { name: "License Support", revenue: 3000, growth: 0.05 },
                    { name: "Hardware", revenue: 1000, growth: -0.02 }
                ]
            };
        }
        return {
            ticker: ticker,
            name: `${ticker} Inc.`,
            description: "Generic company description.",
            segments: []
        };
    }
    async getFinancials(ticker) {
        if (ticker === "TECH") {
            return [
                {
                    year: 2023,
                    revenue: 9000,
                    operatingIncome: 2700,
                    operatingMargin: 0.30,
                    freeCashFlow: 2000,
                    netIncome: 2100
                },
                {
                    year: 2022,
                    revenue: 8000,
                    operatingIncome: 2240,
                    operatingMargin: 0.28,
                    freeCashFlow: 1800,
                    netIncome: 1700
                }
            ];
        }
        return [];
    }
    async getCompetitors(ticker) {
        return [
            { ticker: "COMP1", name: "CloudGoliath", revenueGrowth: 0.20, operatingMargin: 0.25 },
            { ticker: "COMP2", name: "SoftSys", revenueGrowth: 0.15, operatingMargin: 0.32 },
            { ticker: "COMP3", name: "DataDyn", revenueGrowth: 0.30, operatingMargin: 0.18 }
        ];
    }
    async getRelationships(ticker) {
        return [
            { entity: "BigBank Corp", type: "Customer", details: "Major cloud infrastructure client (10% of revenue)" },
            { entity: "GovAgency X", type: "Customer", details: "Long-term support contract" },
            { entity: "ChipMaker Inc", type: "Partner", details: "Strategic hardware alliance" }
        ];
    }
}
