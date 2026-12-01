/** Helpers shared by the /api/admin/* route handlers. Server-only. */
import { revalidatePath, revalidateTag } from 'next/cache';
import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { z } from 'zod';
import { adminGuard } from './admin-auth';
import { getDb } from './db';

export function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/**
 * Runs the guard + database checks every write needs, then the handler.
 * Demo mode (no database) answers 503 with a plain-language reason.
 */
export async function withAdminDb(
  handler: (db: SupabaseClient) => Promise<NextResponse>,
): Promise<NextResponse> {
  const denied = await adminGuard();
  if (denied) return denied;
  const db = getDb();
  if (!db) {
    return fail(
      'Demo mode: the database is not connected yet, so changes cannot be saved. See ADMIN-SETUP.md.',
      503,
    );
  }
  try {
    return await handler(db);
  } catch (err) {
    console.error('[admin]', err);
    return fail(err instanceof Error ? err.message : 'Something went wrong.', 500);
  }
}

export async function parseBody<T extends z.ZodType>(
  request: Request,
  schema: T,
): Promise<{ ok: true; data: z.infer<T> } | { ok: false; response: NextResponse }> {
  let raw: unknown;
  try {
    raw = await request.json();
  } catch {
    return { ok: false, response: fail('Invalid request.') };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const where = first?.path.length ? `${first.path.join('.')}: ` : '';
    return { ok: false, response: fail(`${where}${first?.message ?? 'Invalid data.'}`, 422) };
  }
  return { ok: true, data: parsed.data };
}

/** Refreshes every public page so a save shows up immediately. */
export function refreshSite() {
  revalidateTag('site', { expire: 0 });
  revalidatePath('/', 'layout');
}

/** Turns a Postgres unique-violation into something the owner can act on. */
export function dbError(error: { code?: string; message: string }, what: string): NextResponse {
  if (error.code === '23505') return fail(`Another ${what} already uses that web address (slug).`, 409);
  if (error.code === '23503') return fail(`That ${what} is still in use and can't be removed.`, 409);
  return fail(error.message, 500);
}
