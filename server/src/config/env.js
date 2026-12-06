import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  GOOGLE_CLIENT_ID: z.string().min(1, 'GOOGLE_CLIENT_ID is required'),
  GOOGLE_CLIENT_SECRET: z.string().min(1, 'GOOGLE_CLIENT_SECRET is required'),
  GOOGLE_REDIRECT_URI: z
    .string()
    .url()
    .default('http://localhost:5000/api/auth/google/callback'),
  GMAIL_REDIRECT_URI: z
    .string()
    .url()
    .default('http://localhost:5000/api/gmail/callback'),
  TOKEN_ENCRYPTION_KEY: z.string().optional().default(''),
  DAILY_SEND_LIMIT: z.coerce.number().int().positive().default(15),
  AI_PROVIDER: z.enum(['gemini', 'groq']).default('gemini'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GROQ_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z
    .string()
    .transform((v) => v.trim() || 'gemini-2.5-flash')
    .default('gemini-2.5-flash'),
  GROQ_MODEL: z
    .string()
    .transform((v) => v.trim() || 'llama-3.3-70b-versatile')
    .default('llama-3.3-70b-versatile'),
  ADMIN_EMAILS: z.string().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const missing = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('\n  - ');
  throw new Error(`Invalid environment configuration:\n  - ${missing}`);
}

export const env = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === 'production',
};
