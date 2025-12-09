import { describe, it } from 'node:test';
import assert from 'node:assert';
import { FinancialAnalyzer } from './analysis/financialAnalyzer.js';
import { KenshoMockService } from './services/kenshoMock.js';
describe('Financial Analyzer', () => {
    const analyzer = new FinancialAnalyzer();
    const kensho = new KenshoMockService();
    it('should analyze growth and margins correctly', async () => {
        const profile = await kensho.getCompanyProfile('TECH');
        const financials = await kensho.getFinancials('TECH');
        const competitors = await kensho.getCompetitors('TECH');
        const relationships = await kensho.getRelationships('TECH');
        const result = analyzer.analyze(profile, financials, competitors, relationships);
        assert.ok(result.growthAnalysis.includes('12.5%'), 'Should calculate 12.5% revenue growth');
        assert.ok(result.marginAnalysis.includes('expanded by 200 bps'), 'Should calculate 200 bps margin expansion');
        assert.ok(result.competitorComparison.includes('above the peer average'), 'Should compare margins correctly');
    });
});
