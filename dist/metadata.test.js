import { describe, it } from 'node:test';
import assert from 'node:assert';
import { FccsClient } from './fccs.js';
import { MOCK_DIMENSIONS, MOCK_MEMBERS } from './mockData.js';
describe('FCCS Client Metadata', () => {
    const mockConfig = {
        FCCS_URL: 'https://mock.oraclecloud.com',
        FCCS_USERNAME: 'user',
        FCCS_PASSWORD: 'password',
        FCCS_API_VERSION: 'v3',
        FCCS_MOCK_MODE: true
    };
    const client = new FccsClient(mockConfig);
    it('should return mock dimensions', async () => {
        const dimensions = await client.getDimensions('TestApp');
        assert.deepStrictEqual(dimensions, MOCK_DIMENSIONS);
    });
    it('should return mock members', async () => {
        const members = await client.getMembers('TestApp', 'Account');
        assert.deepStrictEqual(members, MOCK_MEMBERS);
    });
});
