import assert from 'node:assert';
import { describe, it } from 'node:test';
import { FccsClient } from './fccs.js';
import { MOCK_APPLICATIONS, MOCK_JOBS } from './mockData.js';
describe('FccsClient Mock Mode', () => {
    const mockConfig = {
        FCCS_URL: 'https://example.com',
        FCCS_USERNAME: 'user',
        FCCS_PASSWORD: 'password',
        FCCS_API_VERSION: 'v3',
        FCCS_MOCK_MODE: true
    };
    const client = new FccsClient(mockConfig);
    it('should return mock applications', async () => {
        const apps = await client.getApplications();
        assert.deepStrictEqual(apps, MOCK_APPLICATIONS);
    });
    it('should return mock jobs', async () => {
        const jobs = await client.listJobs('Delphi_app');
        assert.deepStrictEqual(jobs, MOCK_JOBS);
    });
    it('should return mock job status', async () => {
        const status = await client.getJobStatus('Delphi_app', '101');
        assert.strictEqual(status.jobId, '101');
        assert.strictEqual(status.status, "Success");
    });
});
