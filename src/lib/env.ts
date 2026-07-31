import { z } from 'zod';

/**
 * All client-side env vars must be prefixed EXPO_PUBLIC_ (Expo inlines these at build time) and
 * must never include a secret — anything sensitive belongs in a Supabase Edge Function secret.
 */
const envSchema = z
  .object({
    EXPO_PUBLIC_DATA_MODE: z.enum(['mock', 'remote']).default('mock'),
    EXPO_PUBLIC_SUPABASE_URL: z.string().url().optional(),
    EXPO_PUBLIC_SUPABASE_ANON_KEY: z.string().min(1).optional(),
    EXPO_PUBLIC_APP_ENV: z.enum(['development', 'preview', 'production']).default('development'),
  })
  .superRefine((value, ctx) => {
    if (value.EXPO_PUBLIC_DATA_MODE === 'remote') {
      if (!value.EXPO_PUBLIC_SUPABASE_URL) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['EXPO_PUBLIC_SUPABASE_URL'],
          message: 'EXPO_PUBLIC_SUPABASE_URL is required when EXPO_PUBLIC_DATA_MODE=remote',
        });
      }
      if (!value.EXPO_PUBLIC_SUPABASE_ANON_KEY) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['EXPO_PUBLIC_SUPABASE_ANON_KEY'],
          message: 'EXPO_PUBLIC_SUPABASE_ANON_KEY is required when EXPO_PUBLIC_DATA_MODE=remote',
        });
      }
    }
  });

export type AppEnv = z.infer<typeof envSchema>;

function loadEnv(): AppEnv {
  const raw = {
    EXPO_PUBLIC_DATA_MODE: process.env.EXPO_PUBLIC_DATA_MODE,
    EXPO_PUBLIC_SUPABASE_URL: process.env.EXPO_PUBLIC_SUPABASE_URL,
    EXPO_PUBLIC_SUPABASE_ANON_KEY: process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY,
    EXPO_PUBLIC_APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
  };

  const result = envSchema.safeParse(raw);
  if (!result.success) {
    const message = result.error.issues.map((issue) => `- ${issue.path.join('.')}: ${issue.message}`).join('\n');
    throw new Error(`Invalid environment configuration:\n${message}`);
  }
  return result.data;
}

export const env = loadEnv();
