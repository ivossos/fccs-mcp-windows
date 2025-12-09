export class FinancialAnalyzer {
    analyze(profile, financials, competitors, relationships) {
        const currentYear = financials[0];
        const priorYear = financials[1];
        // Growth Analysis
        const revenueGrowth = (currentYear.revenue - priorYear.revenue) / priorYear.revenue;
        const cloudSegment = profile.segments.find(s => s.name.toLowerCase().includes('cloud'));
        const cloudGrowth = cloudSegment ? cloudSegment.growth : 0;
        let growthAnalysis = `Overall revenue grew by ${(revenueGrowth * 100).toFixed(1)}% to $${currentYear.revenue}M. `;
        if (cloudSegment) {
            growthAnalysis += `The Cloud segment was a key driver, growing at ${(cloudGrowth * 100).toFixed(1)}%, outpacing the overall company.`;
        }
        // Margin Analysis
        const marginChange = (currentYear.operatingMargin - priorYear.operatingMargin) * 10000; // basis points
        const fcfConversion = currentYear.freeCashFlow / currentYear.netIncome;
        const marginAnalysis = `Operating margin ${marginChange >= 0 ? 'expanded' : 'contracted'} by ${Math.abs(marginChange).toFixed(0)} bps to ${(currentYear.operatingMargin * 100).toFixed(1)}%. ` +
            `Free Cash Flow conversion remains strong at ${(fcfConversion * 100).toFixed(1)}% of Net Income.`;
        // Competitor Comparison
        const avgCompGrowth = competitors.reduce((sum, c) => sum + c.revenueGrowth, 0) / competitors.length;
        const avgCompMargin = competitors.reduce((sum, c) => sum + c.operatingMargin, 0) / competitors.length;
        const competitorComparison = `${profile.name}'s revenue growth of ${(revenueGrowth * 100).toFixed(1)}% compares to the peer average of ${(avgCompGrowth * 100).toFixed(1)}%. ` +
            `Its operating margin of ${(currentYear.operatingMargin * 100).toFixed(1)}% is ${currentYear.operatingMargin > avgCompMargin ? 'above' : 'below'} the peer average of ${(avgCompMargin * 100).toFixed(1)}%.`;
        // Risk Assessment
        const significantCustomers = relationships.filter(r => r.type === 'Customer' && r.details.includes('%'));
        let riskAssessment = "No immediate liquidity risks identified based on strong FCF. ";
        if (significantCustomers.length > 0) {
            riskAssessment += `However, there is customer concentration risk: ${significantCustomers.map(c => c.entity).join(', ')}.`;
        }
        // Simple Valuation (Mock)
        const valuation = `Based on a peer multiple of 25x P/E and current Net Income, the fair value is estimated at $${(currentYear.netIncome * 25 / 1000).toFixed(1)}B.`;
        return {
            companyProfile: profile,
            financials,
            competitors,
            relationships,
            growthAnalysis,
            marginAnalysis,
            competitorComparison,
            riskAssessment,
            valuation
        };
    }
}
