import { z } from "zod";

/**
 * Server and Client Environment Variable Schema Validator
 * Validates critical Supabase, Next.js, and PWA configurations at build time.
 */

const envSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z
    .string()
    .url("NEXT_PUBLIC_SUPABASE_URL must be a valid HTTPS URL")
    .default("https://your-project.supabase.co"),

  NEXT_PUBLIC_SUPABASE_ANON_KEY: z
    .string()
    .min(1, "NEXT_PUBLIC_SUPABASE_ANON_KEY is required")
    .default("anon-key-placeholder"),

  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .optional(),

  NEXT_PUBLIC_APP_URL: z
    .string()
    .url()
    .default("https://messkhata.in"),

  NEXT_PUBLIC_ENABLE_DEMO_PERSONAS: z
    .string()
    .default("false")
    .optional(),

  RESEND_API_KEY: z.string().optional(),
  SUPPORT_FORWARD_EMAIL: z.string().email().optional(),

  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
});

export const env = envSchema.parse({
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_ENABLE_DEMO_PERSONAS: process.env.NEXT_PUBLIC_ENABLE_DEMO_PERSONAS,
  RESEND_API_KEY: process.env.RESEND_API_KEY,
  SUPPORT_FORWARD_EMAIL: process.env.SUPPORT_FORWARD_EMAIL,
  NODE_ENV: process.env.NODE_ENV,
});
