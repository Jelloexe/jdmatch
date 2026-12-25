import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";
export const env = createEnv({
    server: {
        NODE_ENV: z
            .enum(["development", "test", "production"])
            .default("development"),
        DATABASE_URL: z.string().url().optional(),
        // Neon Auth
        NEON_AUTH_BASE_URL: z.string().url().optional(),
        NEON_AUTH_COOKIE_SECRET: z.string().min(32).optional(),
        NEON_AUTH_JWKS_URL: z.string().url().optional(),
        // Cloudflare R2
        R2_ACCOUNT_ID: z.string().min(1).optional(),
        R2_ACCESS_KEY_ID: z.string().min(1).optional(),
        R2_SECRET_ACCESS_KEY: z.string().min(1).optional(),
        R2_BUCKET_NAME: z.string().min(1).default("jdmatch-resumes"),
        // AI Providers
        GEMINI_API_KEY: z.string().min(1).optional(),
        OPENAI_API_KEY: z.string().min(1).optional(),
        AI_PRIMARY_MODEL: z.string().min(1).default("gemini-2.5-flash"),
        // Rate Limiting
        UPSTASH_REDIS_REST_URL: z.string().url().optional(),
        UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
    },
    client: {
        NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
    },
    runtimeEnv: {
        NODE_ENV: process.env.NODE_ENV,
        DATABASE_URL: process.env.DATABASE_URL,
        NEON_AUTH_BASE_URL: process.env.NEON_AUTH_BASE_URL,
        NEON_AUTH_COOKIE_SECRET: process.env.NEON_AUTH_COOKIE_SECRET,
        NEON_AUTH_JWKS_URL: process.env.NEON_AUTH_JWKS_URL,
        R2_ACCOUNT_ID: process.env.R2_ACCOUNT_ID,
        R2_ACCESS_KEY_ID: process.env.R2_ACCESS_KEY_ID,
        R2_SECRET_ACCESS_KEY: process.env.R2_SECRET_ACCESS_KEY,
        R2_BUCKET_NAME: process.env.R2_BUCKET_NAME,
        GEMINI_API_KEY: process.env.GEMINI_API_KEY,
        OPENAI_API_KEY: process.env.OPENAI_API_KEY,
        AI_PRIMARY_MODEL: process.env.AI_PRIMARY_MODEL,
        UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
        UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
        NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
    },
    skipValidation: !!process.env.SKIP_ENV_VALIDATION ||
        process.env.npm_lifecycle_event === "lint",
    emptyStringAsUndefined: true,
});
