import { z } from 'zod';

/**
 * Public runtime configuration. EXPO_PUBLIC_* values are bundled into the app and are NOT secret.
 * Never put service-role / secret keys here.
 */
const envSchema = z.object({
  supabaseUrl: z.url().refine((u) => u.startsWith('https://') || u.startsWith('http://127.0.0.1') || u.startsWith('http://localhost')),
  supabaseKey: z.string().min(20).refine((k) => !k.startsWith('sb_secret_'), 'secret key must never be bundled'),
  appEnv: z.enum(['development', 'preview', 'production']).default('development'),
});

export type AppEnv = z.infer<typeof envSchema>;

const parsed = envSchema.safeParse({
  // Must be referenced statically so Expo can inline them at build time.
  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL,
  supabaseKey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  appEnv: process.env.EXPO_PUBLIC_APP_ENV,
});

/** `null` when configuration is missing/invalid — the app then shows a configuration screen. */
export const env: AppEnv | null = parsed.success ? parsed.data : null;
