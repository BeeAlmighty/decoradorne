/**
 * Owner login for /admin. One password (ADMIN_PASSWORD env var) — no user
 * accounts to manage. A successful login sets an httpOnly cookie holding an
 * expiry timestamp signed with HMAC-SHA256, so the session can't be forged or
 * extended without the secret.
 *
 * Server-only (uses node:crypto and next/headers).
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

export const ADMIN_COOKIE = 'da_admin';
const SESSION_DAYS = 14;

function secret(): string | null {
  return process.env.ADMIN_SESSION_SECRET || process.env.ADMIN_PASSWORD || null;
}

function sign(payload: string, key: string): string {
  return createHmac('sha256', key).update(payload).digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export function isAdminConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD);
}

export function checkPassword(attempt: string): boolean {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) return false;
  // Compare digests so the comparison is constant-time regardless of length.
  const h = (v: string) => createHmac('sha256', 'pw').update(v).digest('hex');
  return safeEqual(h(attempt), h(real));
}

export function createSessionValue(): { value: string; maxAge: number } {
  const key = secret();
  if (!key) throw new Error('ADMIN_PASSWORD is not set');
  const maxAge = SESSION_DAYS * 24 * 60 * 60;
  const expires = String(Date.now() + maxAge * 1000);
  return { value: `${expires}.${sign(expires, key)}`, maxAge };
}

export function isValidSession(value: string | undefined): boolean {
  const key = secret();
  if (!key || !value) return false;
  const [expires, sig] = value.split('.');
  if (!expires || !sig) return false;
  if (!safeEqual(sig, sign(expires, key))) return false;
  return Number(expires) > Date.now();
}

export async function isAdmin(): Promise<boolean> {
  const store = await cookies();
  return isValidSession(store.get(ADMIN_COOKIE)?.value);
}

/** For API routes: returns a 401 response when not logged in, otherwise null. */
export async function adminGuard(): Promise<NextResponse | null> {
  if (await isAdmin()) return null;
  return NextResponse.json({ error: 'Please log in again.' }, { status: 401 });
}
