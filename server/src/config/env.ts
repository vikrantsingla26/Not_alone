import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('5001'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  ROOT_DOMAIN: z.string().default('localhost'),

  MONGODB_URI: z.string().default('mongodb://127.0.0.1:27017/notalone'),

  JWT_ACCESS_SECRET: z.string().min(16).default('development_jwt_access_secret_super_secure_key'),
  JWT_REFRESH_SECRET: z.string().min(16).default('development_jwt_refresh_secret_super_secure_key'),
  COOKIE_SECRET: z.string().min(16).default('development_cookie_secret_super_secure_signing_key'),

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
    .default('vsingla3_be24@thapar.edu')
    .transform((val) => val.split(',').map((e) => e.trim().toLowerCase()).filter(Boolean)),

  SUPER_ADMIN_EMAIL: z.string().email().default('admin@thapar.edu'),

  CLOUDINARY_CLOUD_NAME: z.string().default(''),
  CLOUDINARY_API_KEY: z.string().default(''),
  CLOUDINARY_API_SECRET: z.string().default(''),

  CAMPUS_LAT: z.string().transform(Number).default('30.3564'),
  CAMPUS_LNG: z.string().transform(Number).default('76.3647'),
});

export type Env = z.infer<typeof envSchema>;

let validatedEnv: Env;

try {
  validatedEnv = envSchema.parse(process.env);
} catch (error) {
  if (error instanceof z.ZodError) {
    console.error('❌ Environment validation failed:');
    error.errors.forEach((err) => {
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
