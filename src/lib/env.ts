import { z } from 'zod';

const supabaseEnvSchema = z.object({
  VITE_SUPABASE_URL: z
    .string()
    .url()
    .refine(
      (val) => !val.includes('YOUR_PROJECT_REF'),
      'Replace placeholder VITE_SUPABASE_URL with your real Supabase project URL.',
    ),
  VITE_SUPABASE_ANON_KEY: z
    .string()
    .min(16)
    .refine(
      (val) => !val.includes('YOUR_SUPABASE_'),
      'Replace placeholder VITE_SUPABASE_ANON_KEY with your real Supabase anon/publishable key.',
    ),
});

export interface SupabaseEnvStatus {
  isConfigured: boolean;
  url: string | null;
  anonKey: string | null;
  missingVars: string[];
}

export function getSupabaseEnvStatus(): SupabaseEnvStatus {
  const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
  const rawKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

  const missingVars: string[] = [];
  if (!rawUrl || rawUrl.includes('YOUR_PROJECT_REF')) {
    missingVars.push('VITE_SUPABASE_URL');
  }
  if (!rawKey || rawKey.includes('YOUR_SUPABASE_')) {
    missingVars.push('VITE_SUPABASE_ANON_KEY');
  }

  const parsed = supabaseEnvSchema.safeParse({
    VITE_SUPABASE_URL: rawUrl,
    VITE_SUPABASE_ANON_KEY: rawKey,
  });

  if (!parsed.success) {
    return {
      isConfigured: false,
      url: null,
      anonKey: null,
      missingVars: missingVars.length > 0 ? missingVars : ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY'],
    };
  }

  return {
    isConfigured: true,
    url: parsed.data.VITE_SUPABASE_URL,
    anonKey: parsed.data.VITE_SUPABASE_ANON_KEY,
    missingVars: [],
  };
}
