'use client';

import { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { AdminState } from '@/lib/admin-types';

// ── Data ──────────────────────────────────────────────────────────────────

export async function adminRequest<T = unknown>(
  url: string,
  method: 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  try {
    const res = await fetch(url, {
      method,
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (res.status === 401) {
      window.location.href = '/admin/login';
      return { ok: false, error: 'Please log in again.' };
    }
    const json = (await res.json().catch(() => ({}))) as T & { error?: string };
    if (!res.ok) return { ok: false, error: json.error ?? `Request failed (${res.status})` };
    return { ok: true, data: json };
  } catch {
    return { ok: false, error: 'Network problem — check your connection and try again.' };
  }
}

export function useAdminState() {
  const [state, setState] = useState<AdminState | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/state', { cache: 'no-store' });
      if (res.status === 401) {
        window.location.href = '/admin/login';
        return;
      }
      const json = (await res.json()) as AdminState & { error?: string };
      if (!res.ok) throw new Error(json.error ?? `Failed (${res.status})`);
      setState(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the dashboard.');
    }
  }, []);

  useEffect(() => {
    // Fetching on mount is the point of this hook.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void reload();
  }, [reload]);

  return { state, error, reload };
}

// ── Formatting ────────────────────────────────────────────────────────────

export function naira(n: number): string {
  return `₦${n.toLocaleString('en-NG')}`;
}

/** ISO → value for <input type="date"> in Lagos time. */
export function isoToDateInput(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-CA', { timeZone: 'Africa/Lagos' });
}

/** <input type="date"> value → ISO at the given Lagos wall-clock time (WAT is UTC+1, no DST). */
export function dateInputToIso(value: string, time: 'start' | 'end'): string | null {
  if (!value) return null;
  return new Date(`${value}T${time === 'start' ? '00:00:00' : '23:59:59'}+01:00`).toISOString();
}

export function formatDate(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Africa/Lagos',
  });
}

// ── UI primitives ─────────────────────────────────────────────────────────

export const inputClass =
  'mt-1.5 block w-full rounded-xl border border-[#E8E0D8] bg-white px-3.5 py-2.5 text-sm text-[#1A1410] placeholder:text-[#1A1410]/30 focus:border-[#C9A96E] focus:outline-none focus:ring-2 focus:ring-[#C9A96E]/20 disabled:bg-[#F2EDE8] disabled:text-[#1A1410]/50';

export function Field({
  label,
  hint,
  children,
  className = '',
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#1A1410]/55">
        {label}
      </span>
      {children}
      {hint && <span className="mt-1 block text-xs text-[#1A1410]/45">{hint}</span>}
    </label>
  );
}

export function Button({
  children,
  variant = 'primary',
  busy = false,
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  busy?: boolean;
}) {
  const styles = {
    primary: 'bg-[#1A1410] text-[#FAF7F4] hover:bg-[#3a2c22]',
    secondary: 'bg-white text-[#1A1410] border border-[#E8E0D8] hover:border-[#C9A96E]',
    danger: 'bg-white text-[#B3261E] border border-[#B3261E]/30 hover:bg-[#B3261E]/5',
    ghost: 'text-[#1A1410]/60 hover:text-[#1A1410] hover:bg-[#1A1410]/5',
  }[variant];
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || busy}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    >
      {busy && <Loader2 size={15} className="animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}

export function Notice({ tone, children }: { tone: 'error' | 'success' | 'info'; children: React.ReactNode }) {
  const styles = {
    error: 'border-[#B3261E]/25 bg-[#B3261E]/5 text-[#8C1D18]',
    success: 'border-[#2E7D4F]/25 bg-[#2E7D4F]/5 text-[#1F5C39]',
    info: 'border-[#C9A96E]/35 bg-[#C9A96E]/10 text-[#5C4520]',
  }[tone];
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-xl border px-4 py-3 text-sm ${styles}`}>
      {children}
    </div>
  );
}

export function DemoBanner() {
  return (
    <Notice tone="info">
      <strong className="font-semibold">Demo mode — read only.</strong>{' '}The database isn&rsquo;t
      connected yet, so you&rsquo;re seeing the built-in catalogue and nothing can be saved. Follow
      ADMIN-SETUP.md to go live.
    </Notice>
  );
}

export function LoadingBlock() {
  return (
    <div className="flex items-center gap-2 py-16 text-sm text-[#1A1410]/50">
      <Loader2 size={16} className="animate-spin" /> Loading…
    </div>
  );
}

export function PageTitle({ title, intro, action }: { title: string; intro: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl sm:text-4xl font-light text-[#1A1410]">{title}</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-[#1A1410]/55">{intro}</p>
      </div>
      {action}
    </div>
  );
}

/** Small "Saved" flash used after successful writes. */
export function useFlash(): [string | null, (msg: string) => void] {
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 3500);
    return () => clearTimeout(t);
  }, [msg]);
  return [msg, setMsg];
}
