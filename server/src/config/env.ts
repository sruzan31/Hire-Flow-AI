import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load .env from server dir or root dir
dotenv.config();
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('5001'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  CORS_ORIGINS: z.string().optional().default(''),
  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/hireflow'),
  JWT_SECRET: z.string().default('hire-flow-development-secret-key-32-chars-min'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_SECRET: z.string().default('cookie-dev-secret-12345'),
  COOKIE_DOMAIN: z.string().optional().default(''),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-1.5-flash'),
  RESEND_API_KEY: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('notifications@hireflow.ai'),
  // Storage provider configuration (local | cloudinary | s3)
  STORAGE_PROVIDER: z.enum(['local', 'cloudinary', 's3']).default('local'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  AWS_ACCESS_KEY_ID: z.string().optional().default(''),
  AWS_SECRET_ACCESS_KEY: z.string().optional().default(''),
  AWS_REGION: z.string().optional().default('us-east-1'),
  AWS_S3_BUCKET: z.string().optional().default(''),
  // Model Context Protocol (MCP) server configuration
  MCP_ENABLED: z.string().transform((v) => v === 'true' || v === '1').default('true'),
  MCP_API_KEY: z.string().optional().default(''),
  // Optional remote Python resume-parser service URL (for split Render deployment)
  RESUME_PARSER_URL: z.string().optional().default(''),
  MAX_RESUME_SIZE_MB: z.string().transform(Number).default('10'),
  // Demo Recruiter Account Configuration (configurable for production)
  DEMO_MODE_ENABLED: z.string().transform((v) => v === 'true' || v === '1').default('true'),
  DEMO_RECRUITER_EMAIL: z.string().default('recruiter.demo@hireflow.ai'),
  DEMO_RECRUITER_PASSWORD: z.string().default('Demo@12345'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment configuration:', parsed.error.format());
  throw new Error('Environment variable validation failed');
}

if (parsed.data.NODE_ENV === 'production') {
  const missing: string[] = [];
  if (!parsed.data.MONGODB_URI || parsed.data.MONGODB_URI.includes('127.0.0.1')) {
    missing.push('MONGODB_URI (must point to a production MongoDB Atlas cluster)');
  }
  if (parsed.data.JWT_SECRET === 'hire-flow-development-secret-key-32-chars-min') {
    missing.push('JWT_SECRET (must not use development default)');
  }
  if (parsed.data.COOKIE_SECRET === 'cookie-dev-secret-12345') {
    missing.push('COOKIE_SECRET (must not use development default)');
  }
  if (missing.length > 0) {
    throw new Error(`Missing or insecure production environment variables: ${missing.join(', ')}`);
  }
}

export const env = parsed.data;
