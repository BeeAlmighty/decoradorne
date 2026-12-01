'use client';

import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import type { RentalItemRecord } from '@/lib/deals';
import type { AdminCategory } from '@/lib/admin-types';
import { Button, Field, Notice, adminRequest, inputClass } from './ui';

type Draft = { slug: string | null; label: string; blurb: string; sortOrder: string };

/** Add, rename and remove the catalogue's category filters. */
export function CategoryManager({
  categories,
  items,
  readOnly,
  onChanged,
}: {
  categories: AdminCategory[];
  items: RentalItemRecord[];
  readOnly: boolean;
  onChanged: (message: string) => void;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const nextSort = categories.reduce((m, c) => Math.max(m, c.sortOrder), 0) + 1;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setBusy(true);
    setError(null);
    const payload = { label: draft.label, blurb: draft.blurb, sortOrder: Number(draft.sortOrder) || 0 };
    const res = draft.slug
      ? await adminRequest(`/api/admin/categories?slug=${encodeURIComponent(draft.slug)}`, 'PATCH', payload)
      : await adminRequest('/api/admin/categories', 'POST', payload);
    setBusy(false);
    if (!res.ok) return setError(res.error);
    setDraft(null);
    onChanged(`Category “${payload.label}” saved.`);
  }

  async function remove(c: AdminCategory) {
    if (!window.confirm(`Delete the “${c.label}” category?`)) return;
    setError(null);
    const res = await adminRequest(`/api/admin/categories?slug=${encodeURIComponent(c.slug)}`, 'DELETE');
    if (!res.ok) return setError(res.error);
    onChanged(`Category “${c.label}” deleted.`);
  }

  return (
    <section className="rounded-2xl border border-[#E8E0D8] bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-[#1A1410]">Categories</h2>
          <p className="text-sm text-[#1A1410]/55">The filter buttons customers use on the rentals page.</p>
        </div>
        {!readOnly && (
          <Button variant="secondary" onClick={() => setDraft({ slug: null, label: '', blurb: '', sortOrder: String(nextSort) })}>
            <Plus size={15} /> Add category
          </Button>
        )}
      </div>

      {error && (
        <div className="mt-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}

      {draft && (
        <form onSubmit={save} className="mt-5 grid gap-4 rounded-xl bg-[#FAF7F4] p-4 sm:grid-cols-[1fr_2fr_90px]">
          <Field label="Name">
            <input required value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Short description">
            <input value={draft.blurb} onChange={(e) => setDraft({ ...draft, blurb: e.target.value })} className={inputClass} />
          </Field>
          <Field label="Order">
            <input inputMode="numeric" value={draft.sortOrder} onChange={(e) => setDraft({ ...draft, sortOrder: e.target.value })} className={inputClass} />
          </Field>
          <div className="flex gap-2 sm:col-span-3">
            <Button type="submit" busy={busy}>
              Save category
            </Button>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <ul className="mt-5 divide-y divide-[#E8E0D8]">
        {categories.map((c) => {
          const count = items.filter((i) => i.category === c.slug).length;
          return (
            <li key={c.slug} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#1A1410]">
                  {c.label} <span className="font-normal text-[#1A1410]/45">· {count} item{count === 1 ? '' : 's'}</span>
                </p>
                {c.blurb && <p className="truncate text-xs text-[#1A1410]/50">{c.blurb}</p>}
              </div>
              {!readOnly && (
                <>
                  <button
                    type="button"
                    aria-label={`Edit ${c.label}`}
                    onClick={() => setDraft({ slug: c.slug, label: c.label, blurb: c.blurb, sortOrder: String(c.sortOrder) })}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#1A1410]/55 hover:bg-[#1A1410]/5"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${c.label}`}
                    onClick={() => void remove(c)}
                    disabled={count > 0}
                    title={count > 0 ? 'Move or delete its items first' : undefined}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#B3261E]/70 hover:bg-[#B3261E]/5 disabled:cursor-not-allowed disabled:opacity-30"
                  >
                    <Trash2 size={15} />
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
