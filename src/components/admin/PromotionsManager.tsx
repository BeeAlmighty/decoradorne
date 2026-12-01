'use client';

import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { isPromotionLive, type Promotion } from '@/lib/deals';
import {
  Button,
  DemoBanner,
  Field,
  LoadingBlock,
  Notice,
  PageTitle,
  adminRequest,
  dateInputToIso,
  formatDate,
  inputClass,
  isoToDateInput,
  useAdminState,
  useFlash,
} from './ui';

interface Draft {
  id: string | null;
  title: string;
  percentOff: string;
  category: string;
  starts: string;
  ends: string;
  active: boolean;
  showBanner: boolean;
}

const EMPTY: Draft = {
  id: null,
  title: '',
  percentOff: '10',
  category: 'all',
  starts: '',
  ends: '',
  active: true,
  showBanner: true,
};

function status(p: Promotion, now: Date): { label: string; tone: string } {
  if (!p.active) return { label: 'Paused', tone: 'bg-[#1A1410]/8 text-[#1A1410]/60' };
  if (p.endsAt && new Date(p.endsAt) <= now) return { label: 'Ended', tone: 'bg-[#1A1410]/8 text-[#1A1410]/50' };
  if (p.startsAt && new Date(p.startsAt) > now) return { label: 'Scheduled', tone: 'bg-[#C9A96E]/15 text-[#7A5B26]' };
  return { label: 'Running now', tone: 'bg-[#2E7D4F]/12 text-[#1F5C39]' };
}

export function PromotionsManager() {
  const { state, error, reload } = useAdminState();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!state) return <LoadingBlock />;

  const now = new Date();
  const labelFor = (slug: string | null) =>
    slug === null ? 'Everything' : state.categories.find((c) => c.slug === slug)?.label ?? slug;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    setFormError(null);
    setBusy(true);
    const payload = {
      title: draft.title,
      percentOff: Number(draft.percentOff),
      category: draft.category === 'all' ? null : draft.category,
      startsAt: dateInputToIso(draft.starts, 'start'),
      endsAt: dateInputToIso(draft.ends, 'end'),
      active: draft.active,
      showBanner: draft.showBanner,
    };
    const res = draft.id
      ? await adminRequest(`/api/admin/promotions?id=${draft.id}`, 'PATCH', payload)
      : await adminRequest('/api/admin/promotions', 'POST', payload);
    setBusy(false);
    if (!res.ok) return setFormError(res.error);
    setDraft(null);
    setFlash('Promotion saved. Prices on the site are updated.');
    void reload();
  }

  async function remove(p: Promotion) {
    if (!window.confirm(`Delete the promotion “${p.title}”?`)) return;
    const res = await adminRequest(`/api/admin/promotions?id=${p.id}`, 'DELETE');
    if (!res.ok) return setFlash(res.error);
    setFlash('Promotion deleted.');
    void reload();
  }

  async function toggle(p: Promotion) {
    const res = await adminRequest(`/api/admin/promotions?id=${p.id}`, 'PATCH', {
      title: p.title,
      percentOff: p.percentOff,
      category: p.category,
      startsAt: p.startsAt,
      endsAt: p.endsAt,
      active: !p.active,
      showBanner: p.showBanner,
    });
    if (!res.ok) return setFlash(res.error);
    setFlash(p.active ? 'Promotion paused.' : 'Promotion switched on.');
    void reload();
  }

  return (
    <div className="space-y-8">
      {!state.live && <DemoBanner />}

      <PageTitle
        title="Discounts"
        intro="Run a percentage off the whole catalogue or one category, for a set period. For a discount on a single item, open it in Products and set a sale price."
        action={
          <Button onClick={() => setDraft({ ...EMPTY })} disabled={!state.live}>
            <Plus size={16} /> New promotion
          </Button>
        }
      />

      {flash && <Notice tone="success">{flash}</Notice>}

      {draft && (
        <form onSubmit={save} className="space-y-5 rounded-2xl border border-[#E8E0D8] bg-white p-5 sm:p-6">
          <h2 className="font-display text-2xl text-[#1A1410]">{draft.id ? 'Edit promotion' : 'New promotion'}</h2>
          <Field label="Title customers see" hint="e.g. “December Sale: 15% off all lanterns”">
            <input required value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} className={inputClass} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Percent off">
              <div className="relative">
                <input
                  required
                  type="number"
                  min={1}
                  max={90}
                  value={draft.percentOff}
                  onChange={(e) => setDraft({ ...draft, percentOff: e.target.value })}
                  className={`${inputClass} pr-9`}
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 mt-0.5 -translate-y-1/2 text-sm text-[#1A1410]/45">%</span>
              </div>
            </Field>
            <Field label="Applies to">
              <select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })} className={inputClass}>
                <option value="all">Everything in the catalogue</option>
                {state.categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    Only {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Starts" hint="Blank = straight away">
              <input type="date" value={draft.starts} onChange={(e) => setDraft({ ...draft, starts: e.target.value })} className={inputClass} />
            </Field>
            <Field label="Ends (last day)" hint="Blank = until you stop it">
              <input type="date" value={draft.ends} onChange={(e) => setDraft({ ...draft, ends: e.target.value })} className={inputClass} />
            </Field>
          </div>
          <div className="space-y-2">
            <label className="flex min-h-11 items-center gap-3 text-sm text-[#1A1410]">
              <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} className="h-5 w-5 accent-[#1A1410]" />
              Switched on
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm text-[#1A1410]">
              <input type="checkbox" checked={draft.showBanner} onChange={(e) => setDraft({ ...draft, showBanner: e.target.checked })} className="h-5 w-5 accent-[#1A1410]" />
              Announce it in the strip at the top of every page
            </label>
          </div>
          <p className="text-xs text-[#1A1410]/50">
            If an item also has its own sale price, customers get whichever price is lower — discounts never stack.
          </p>
          {formError && <Notice tone="error">{formError}</Notice>}
          <div className="flex gap-2">
            <Button type="submit" busy={busy}>
              Save promotion
            </Button>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              Cancel
            </Button>
          </div>
        </form>
      )}

      <ul className="space-y-3">
        {state.promotions.length === 0 && (
          <li className="rounded-2xl border border-dashed border-[#E8E0D8] px-5 py-10 text-center text-sm text-[#1A1410]/50">
            No promotions yet.
          </li>
        )}
        {state.promotions.map((p) => {
          const s = status(p, now);
          return (
            <li key={p.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-[#E8E0D8] bg-white px-5 py-4">
              <span className="font-display text-3xl text-[#1A1410]">{p.percentOff}%</span>
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#1A1410]">
                  {p.title}
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${s.tone}`}>{s.label}</span>
                </p>
                <p className="mt-0.5 text-xs text-[#1A1410]/50">
                  {labelFor(p.category)}
                  {p.startsAt ? ` · from ${formatDate(p.startsAt)}` : ''}
                  {p.endsAt ? ` · until ${formatDate(p.endsAt)}` : ' · no end date'}
                  {p.showBanner && isPromotionLive(p, now) ? ' · in top banner' : ''}
                </p>
              </div>
              {state.live && (
                <div className="flex items-center gap-1">
                  <Button variant="secondary" onClick={() => void toggle(p)}>
                    {p.active ? 'Pause' : 'Switch on'}
                  </Button>
                  <button
                    type="button"
                    aria-label={`Edit ${p.title}`}
                    onClick={() =>
                      setDraft({
                        id: p.id,
                        title: p.title,
                        percentOff: String(p.percentOff),
                        category: p.category ?? 'all',
                        starts: isoToDateInput(p.startsAt),
                        ends: isoToDateInput(p.endsAt),
                        active: p.active,
                        showBanner: p.showBanner,
                      })
                    }
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#1A1410]/55 hover:bg-[#1A1410]/5"
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${p.title}`}
                    onClick={() => void remove(p)}
                    className="flex h-11 w-11 items-center justify-center rounded-full text-[#B3261E]/70 hover:bg-[#B3261E]/5"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
