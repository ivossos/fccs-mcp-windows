import { describe, it } from 'node:test';
import assert from 'node:assert';
import * as fs from 'fs';
import * as path from 'path';
import { MemoGenerator } from './reporting/memoGenerator.js';
import { FinancialAnalyzer } from './analysis/financialAnalyzer.js';
import { KenshoMockService } from './services/kenshoMock.js';
describe('Memo Generator', () => {
    const generator = new MemoGenerator();
    const analyzer = new FinancialAnalyzer();
    const kensho = new KenshoMockService();
    it('should generate a docx file', async () => {
        const profile = await kensho.getCompanyProfile('TECH');
        const financials = await kensho.getFinancials('TECH');
        const competitors = await kensho.getCompetitors('TECH');
        const relationships = await kensho.getRelationships('TECH');
        const result = analyzer.analyze(profile, financials, competitors, relationships);
        const outputPath = path.resolve(process.cwd(), 'test_memo.docx');
        await generator.generate(result, outputPath);
        assert.ok(fs.existsSync(outputPath), 'File should exist');
        // Cleanup
        fs.unlinkSync(outputPath);
    });
});
