import fs from 'fs';
import path from 'path';
import { z } from 'zod';

const loadLocalEnvFiles = () => {
  if (process.env.NODE_ENV === 'test') return;

  const candidates = [
    path.resolve(process.cwd(), '.env'),
    path.resolve(process.cwd(), '../.env'),
  ];

  for (const filePath of candidates) {
    if (!fs.existsSync(filePath)) continue;
    const raw = fs.readFileSync(filePath, 'utf8');
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx <= 0) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (process.env[key] === undefined) {
        process.env[key] = val;
      }
    }
  }
};

loadLocalEnvFiles();

const DEV_DEFAULT_JWT_ACCESS = 'development_jwt_access_secret_super_secure_key';
const DEV_DEFAULT_JWT_REFRESH = 'development_jwt_refresh_secret_super_secure_key';
const DEV_DEFAULT_COOKIE = 'development_cookie_secret_super_secure_signing_key';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
    PORT: z.string().default('5001').transform(Number),
    FRONTEND_URL: z.string().url().default('http://localhost:5173'),
    ROOT_DOMAIN: z.string().default('localhost'),

    MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/notalone'),

    JWT_ACCESS_SECRET: z.string().min(16).default(DEV_DEFAULT_JWT_ACCESS),
    JWT_REFRESH_SECRET: z.string().min(16).default(DEV_DEFAULT_JWT_REFRESH),
    COOKIE_SECRET: z.string().min(16).default(DEV_DEFAULT_COOKIE),

    GOOGLE_CLIENT_ID: z.string().default('mock-client-id.apps.googleusercontent.com'),
    GOOGLE_CLIENT_SECRET: z.string().default('mock-client-secret'),
    GOOGLE_REDIRECT_URI: z.string().url().default('http://localhost:5001/api/v1/auth/google/callback'),

    ALLOWED_EMAIL_DOMAINS: z
      .string()
      .default('thapar.edu')
      .transform((val) => val.split(',').map((d) => d.trim().toLowerCase()).filter(Boolean)),
    ALLOWED_EXTRA_EMAILS: z
      .string()
      .default('')
      .transform((val) => val.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)),
    REQUIRE_HD: z
      .string()
      .default('false')
      .transform((val) => val.toLowerCase() === 'true'),

    ADMIN_EMAILS: z
      .string()
      .default('vsingla3_be24@thapar.edu,tbansal1_be24@thapar.edu')
      .transform((val) => val.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)),

    SUPER_ADMIN_EMAIL: z.string().email().default('admin@thapar.edu'),

    CLOUDINARY_CLOUD_NAME: z.string().default(''),
    CLOUDINARY_API_KEY: z.string().default(''),
    CLOUDINARY_API_SECRET: z.string().default(''),

    CAMPUS_LAT: z.string().default('30.3564').transform(Number),
    CAMPUS_LNG: z.string().default('76.3647').transform(Number),
  })
  .superRefine((val, ctx) => {
    if (val.NODE_ENV !== 'production') return;

    const addIssue = (path: string, message: string) => {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: [path],
        message,
      });
    };

    if (!process.env.MONGODB_URI?.trim()) {
      addIssue('MONGODB_URI', 'MONGODB_URI is required in production');
    }
    if (!process.env.JWT_ACCESS_SECRET || val.JWT_ACCESS_SECRET === DEV_DEFAULT_JWT_ACCESS || val.JWT_ACCESS_SECRET.length < 32) {
      addIssue('JWT_ACCESS_SECRET', 'Production requires a strong random JWT_ACCESS_SECRET (>=32 chars)');
    }
    if (!process.env.JWT_REFRESH_SECRET || val.JWT_REFRESH_SECRET === DEV_DEFAULT_JWT_REFRESH || val.JWT_REFRESH_SECRET.length < 32) {
      addIssue('JWT_REFRESH_SECRET', 'Production requires a strong random JWT_REFRESH_SECRET (>=32 chars)');
    }
    if (!process.env.COOKIE_SECRET || val.COOKIE_SECRET === DEV_DEFAULT_COOKIE || val.COOKIE_SECRET.length < 32) {
      addIssue('COOKIE_SECRET', 'Production requires a strong random COOKIE_SECRET (>=32 chars)');
    }
    if (!process.env.GOOGLE_CLIENT_ID || val.GOOGLE_CLIENT_ID.startsWith('mock-')) {
      addIssue('GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_ID is required in production');
    }
    if (!process.env.GOOGLE_CLIENT_SECRET || val.GOOGLE_CLIENT_SECRET === 'mock-client-secret') {
      addIssue('GOOGLE_CLIENT_SECRET', 'GOOGLE_CLIENT_SECRET is required in production');
    }
    if (!val.FRONTEND_URL.startsWith('https://')) {
      addIssue('FRONTEND_URL', 'FRONTEND_URL must use https:// in production');
    }
  });

export type Env = z.infer<typeof envSchema>;

const normalizeEnvForParse = (rawEnv: NodeJS.ProcessEnv): Record<string, string | undefined> => {
  const normalized: Record<string, string | undefined> = { ...rawEnv };
  const renderUrl = rawEnv.RENDER_EXTERNAL_URL?.trim().replace(/\/+$/, '');
  const explicitFrontendUrl = rawEnv.FRONTEND_URL?.trim().replace(/\/+$/, '');

  if (explicitFrontendUrl) {
    normalized.FRONTEND_URL = explicitFrontendUrl;
  } else if (renderUrl) {
    normalized.FRONTEND_URL = renderUrl;
  } else {
    delete normalized.FRONTEND_URL;
  }

  const explicitRedirectUri = rawEnv.GOOGLE_REDIRECT_URI?.trim();
  if (explicitRedirectUri) {
    normalized.GOOGLE_REDIRECT_URI = explicitRedirectUri;
  } else if (
    rawEnv.NODE_ENV === 'production' &&
    normalized.FRONTEND_URL?.startsWith('https://')
  ) {
    normalized.GOOGLE_REDIRECT_URI = `${normalized.FRONTEND_URL}/api/v1/auth/google/callback`;
  } else {
    delete normalized.GOOGLE_REDIRECT_URI;
  }

  return normalized;
};

let validatedEnv: Env;

try {
  validatedEnv = envSchema.parse(normalizeEnvForParse(process.env));
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error('❌ Environment validation failed:');
    error.issues.forEach((err) => {
      console.error(`  - ${err.path.join('.')}: ${err.message}`);
    });
  } else {
    console.error('❌ Unexpected error during env validation:', error);
  }
  // Fall back to defaults in non-production if parsing fails
  if (process.env.NODE_ENV === 'production') {
    process.exit(1);
  }
  validatedEnv = envSchema.parse({});
}

export const env = validatedEnv;
