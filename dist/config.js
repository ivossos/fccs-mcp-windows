import dotenv from 'dotenv';
import { z } from 'zod';
dotenv.config();
const ConfigSchema = z.object({
    FCCS_URL: z.string().url().optional(),
    FCCS_USERNAME: z.string().min(1).optional(),
    FCCS_PASSWORD: z.string().min(1).optional(),
    FCCS_API_VERSION: z.string().default('v3'),
    FCCS_MOCK_MODE: z.string().transform((val) => val === 'true').optional(),
});
export function loadConfig() {
    try {
        return ConfigSchema.parse(process.env);
    }
    catch (error) {
        if (error instanceof z.ZodError) {
            const missingVars = error.issues.map((issue) => issue.path.join('.')).join(', ');
            throw new Error(`Missing or invalid environment variables: ${missingVars}`);
        }
        throw error;
    }
}
