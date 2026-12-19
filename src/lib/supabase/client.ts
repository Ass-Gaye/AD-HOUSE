import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseEnvStatus } from '../env';
import type { Database } from './database.types';

const envStatus = getSupabaseEnvStatus();

export const isSupabaseConfigured = envStatus.isConfigured;
export const missingSupabaseVars = envStatus.missingVars;

/**
 * Typed Supabase browser client.
 * Returns null when VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY are not yet configured,
 * ensuring the storefront never crashes or pretends to be connected to a database.
 */
export const supabase: SupabaseClient<Database> | null =
  envStatus.isConfigured && envStatus.url && envStatus.anonKey
    ? createClient<Database>(envStatus.url, envStatus.anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
        realtime: {
          params: {
            eventsPerSecond: 5,
          },
        },
      })
    : null;
