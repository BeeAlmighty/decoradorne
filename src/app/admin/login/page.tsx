'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Lock } from 'lucide-react';
import { Button, Field, Notice, inputClass } from '@/components/admin/ui';

export default function AdminLoginPage() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error ?? 'Could not log in.');
        setBusy(false);
        return;
      }
      router.replace('/admin');
      router.refresh();
    } catch {
      setError('Network problem — try again.');
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF7F4] px-5">
      <form
        onSubmit={submit}
        className="w-full max-w-sm rounded-3xl border border-[#E8E0D8] bg-white p-8 shadow-[0_20px_60px_-30px_rgba(26,20,16,0.35)]"
      >
        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#C9A96E]/15 text-[#A8834A]">
          <Lock size={18} />
        </span>
        <h1 className="mt-5 font-display text-3xl font-light text-[#1A1410]">Decor Adorne admin</h1>
        <p className="mt-1.5 text-sm text-[#1A1410]/55">
          Manage rental products, discounts and company info.
        </p>

        <Field label="Password" className="mt-7">
          <input
            type="password"
            autoComplete="current-password"
            required
            autoFocus
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </Field>

        {error && (
          <div className="mt-4">
            <Notice tone="error">{error}</Notice>
          </div>
        )}

        <Button type="submit" busy={busy} className="mt-6 w-full">
          Log in
        </Button>
      </form>
    </div>
  );
}
