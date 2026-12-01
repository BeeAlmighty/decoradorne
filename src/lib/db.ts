import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Server-only Supabase client (service role). Every table has RLS on with no
 * policies, so nothing is reachable from the browser — all reads and writes
 * go through server code. Never import this from a 'use client' file.
 *
 * Returns null when the keys are not set: the site then runs in demo mode on
 * the static catalogue in src/lib/rentals.ts.
 */
export function getDb(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function isDbConfigured(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export const IMAGE_BUCKET = 'rental-images';
