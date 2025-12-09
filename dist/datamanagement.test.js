import { describe, it } from 'node:test';
import assert from 'node:assert';
import { FccsClient } from './fccs.js';
import { MOCK_DATA_RULE_RESULT } from './mockData.js';
describe('FCCS Client Data Management', () => {
    const mockConfig = {
        FCCS_URL: 'https://mock.oraclecloud.com',
        FCCS_USERNAME: 'user',
        FCCS_PASSWORD: 'password',
        FCCS_API_VERSION: 'v3',
        FCCS_MOCK_MODE: true
    };
    const client = new FccsClient(mockConfig);
    it('should run data rule in mock mode', async () => {
        const result = await client.runDataRule('TestApp', 'Import Data', 'Jan-23', 'Jan-23');
        assert.strictEqual(result.jobName, 'Import Data');
        assert.strictEqual(result.status, MOCK_DATA_RULE_RESULT.status);
    });
});
