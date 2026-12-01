'use client';

import { useState } from 'react';
import { Trash2, X } from 'lucide-react';
import type { RentalItemRecord } from '@/lib/deals';
import type { AdminCategory } from '@/lib/admin-types';
import {
  Button,
  Field,
  Notice,
  adminRequest,
  dateInputToIso,
  inputClass,
  isoToDateInput,
} from './ui';
import { ImageField } from './ImageField';

interface Draft {
  name: string;
  slug: string;
  category: string;
  price: string;
  salePrice: string;
  saleEnds: string;
  images: string[];
  size: string;
  note: string;
  description: string;
  status: 'active' | 'hidden';
  sortOrder: string;
}

function toDraft(item: RentalItemRecord | null, categories: AdminCategory[], nextSort: number): Draft {
  if (!item) {
    return {
      name: '',
      slug: '',
      category: categories[0]?.slug ?? '',
      price: '',
      salePrice: '',
      saleEnds: '',
      images: [],
      size: '',
      note: '',
      description: '',
      status: 'active',
      sortOrder: String(nextSort),
    };
  }
  return {
    name: item.name,
    slug: item.slug,
    category: item.category,
    price: String(item.price),
    salePrice: item.salePrice === null ? '' : String(item.salePrice),
    saleEnds: isoToDateInput(item.saleEndsAt),
    images: item.images,
    size: item.size ?? '',
    note: item.note ?? '',
    description: item.description,
    status: item.status,
    sortOrder: String(item.sortOrder),
  };
}

const toNaira = (v: string) => Number(v.replace(/[^\d]/g, ''));

/** Slide-over form to add or edit one rental product. */
export function ItemEditor({
  item,
  categories,
  nextSort,
  readOnly,
  onClose,
  onSaved,
}: {
  item: RentalItemRecord | null;
  categories: AdminCategory[];
  nextSort: number;
  readOnly: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(item, categories, nextSort));
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<'save' | 'delete' | null>(null);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const price = toNaira(draft.price);
  const sale = draft.salePrice.trim() === '' ? null : toNaira(draft.salePrice);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!draft.price.trim()) return setError('Enter a price.');
    if (sale !== null && sale >= price) return setError('The sale price must be lower than the normal price.');

    setBusy('save');
    const payload = {
      name: draft.name,
      slug: draft.slug || undefined,
      category: draft.category,
      price,
      salePrice: sale,
      saleEndsAt: sale === null ? null : dateInputToIso(draft.saleEnds, 'end'),
      images: draft.images,
      size: draft.size || null,
      note: draft.note || null,
      description: draft.description,
      status: draft.status,
      sortOrder: Number(draft.sortOrder) || 0,
    };
    const res = item
      ? await adminRequest(`/api/admin/items?id=${encodeURIComponent(item.id)}`, 'PATCH', payload)
      : await adminRequest('/api/admin/items', 'POST', payload);
    setBusy(null);
    if (!res.ok) return setError(res.error);
    onSaved(item ? `Saved “${draft.name}”.` : `Added “${draft.name}”. It's live on the site now.`);
  }

  async function remove() {
    if (!item) return;
    if (!window.confirm(`Delete “${item.name}” permanently? To take it off the site for now, set it to Hidden instead.`)) return;
    setBusy('delete');
    const res = await adminRequest(`/api/admin/items?id=${encodeURIComponent(item.id)}`, 'DELETE');
    setBusy(null);
    if (!res.ok) return setError(res.error);
    onSaved(`Deleted “${item.name}”.`);
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#1A1410]/40">
      <form
        onSubmit={save}
        className="flex h-full w-full max-w-xl flex-col bg-[#FAF7F4] shadow-2xl"
        aria-label={item ? `Edit ${item.name}` : 'Add a product'}
      >
        <div className="flex items-center justify-between border-b border-[#E8E0D8] px-5 py-4">
          <h2 className="font-display text-2xl text-[#1A1410]">{item ? 'Edit product' : 'Add a product'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-[#1A1410]/5">
            <X size={18} />
          </button>
        </div>

        <fieldset disabled={readOnly} className="flex-1 space-y-5 overflow-y-auto px-5 py-6">
          <Field label="Name">
            <input required value={draft.name} onChange={(e) => set('name', e.target.value)} className={inputClass} placeholder="e.g. Brass Arabian Lantern" />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Category">
              <select value={draft.category} onChange={(e) => set('category', e.target.value)} className={inputClass} required>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Show on site">
              <select value={draft.status} onChange={(e) => set('status', e.target.value as Draft['status'])} className={inputClass}>
                <option value="active">Visible</option>
                <option value="hidden">Hidden</option>
              </select>
            </Field>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Price (₦)" hint="Per item, per event">
              <input required inputMode="numeric" value={draft.price} onChange={(e) => set('price', e.target.value)} className={inputClass} placeholder="50000" />
            </Field>
            <Field label="Size" hint="Optional, e.g. 16ft × 8ft">
              <input value={draft.size} onChange={(e) => set('size', e.target.value)} className={inputClass} />
            </Field>
          </div>

          <div className="rounded-2xl border border-[#E8E0D8] bg-white p-4">
            <p className="text-sm font-semibold text-[#1A1410]">Sale price</p>
            <p className="mt-0.5 text-xs text-[#1A1410]/50">
              Optional. Shows the new price with the old one crossed out. Leave blank for no sale.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <Field label="Sale price (₦)">
                <input inputMode="numeric" value={draft.salePrice} onChange={(e) => set('salePrice', e.target.value)} className={inputClass} placeholder="—" />
              </Field>
              <Field label="Sale ends" hint="Blank = until you remove it">
                <input type="date" value={draft.saleEnds} onChange={(e) => set('saleEnds', e.target.value)} className={inputClass} disabled={readOnly || sale === null} />
              </Field>
            </div>
            {sale !== null && price > 0 && sale < price && (
              <p className="mt-2 text-xs text-[#2E7D4F]">{Math.round(((price - sale) / price) * 100)}% off</p>
            )}
          </div>

          <Field label="Photos" hint="The first photo is the one shown in the catalogue. Up to 8.">
            <ImageField images={draft.images} onChange={(v) => set('images', v)} disabled={readOnly} />
          </Field>

          <Field label="Description">
            <textarea rows={4} value={draft.description} onChange={(e) => set('description', e.target.value)} className={inputClass} placeholder="What it is, what it's good for." />
          </Field>

          <Field label="Extra note" hint="Optional: colours available, set contents…">
            <input value={draft.note} onChange={(e) => set('note', e.target.value)} className={inputClass} />
          </Field>

          <div className="grid grid-cols-2 gap-4">
            <Field label="Order in catalogue" hint="Lower numbers show first">
              <input inputMode="numeric" value={draft.sortOrder} onChange={(e) => set('sortOrder', e.target.value)} className={inputClass} />
            </Field>
            <Field label="Web address" hint="Leave blank to make one from the name">
              <input value={draft.slug} onChange={(e) => set('slug', e.target.value)} className={inputClass} placeholder="auto" />
            </Field>
          </div>

          {error && <Notice tone="error">{error}</Notice>}
        </fieldset>

        <div className="flex items-center gap-3 border-t border-[#E8E0D8] bg-white px-5 py-4">
          {item && !readOnly && (
            <Button variant="danger" onClick={remove} busy={busy === 'delete'} disabled={busy !== null}>
              <Trash2 size={15} /> Delete
            </Button>
          )}
          <div className="ml-auto flex gap-2">
            <Button variant="secondary" onClick={onClose}>
              {readOnly ? 'Close' : 'Cancel'}
            </Button>
            {!readOnly && (
              <Button type="submit" busy={busy === 'save'} disabled={busy !== null}>
                {item ? 'Save changes' : 'Add product'}
              </Button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}
