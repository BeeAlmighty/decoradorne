'use client';

/* eslint-disable @next/next/no-img-element -- admin thumbnails of arbitrary uploaded URLs */
import { useMemo, useState } from 'react';
import { EyeOff, Plus, Search } from 'lucide-react';
import { isSaleLive, type RentalItemRecord } from '@/lib/deals';
import {
  Button,
  DemoBanner,
  LoadingBlock,
  Notice,
  PageTitle,
  formatDate,
  naira,
  useAdminState,
  useFlash,
} from './ui';
import { ItemEditor } from './ItemEditor';
import { CategoryManager } from './CategoryManager';

type Editing = { item: RentalItemRecord | null } | null;

export function CatalogueManager() {
  const { state, error, reload } = useAdminState();
  const [editing, setEditing] = useState<Editing>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [flash, setFlash] = useFlash();

  const visible = useMemo(() => {
    if (!state) return [];
    const q = query.trim().toLowerCase();
    return state.items.filter(
      (i) =>
        (category === 'all' || i.category === category) &&
        (!q || i.name.toLowerCase().includes(q) || (i.size ?? '').toLowerCase().includes(q)),
    );
  }, [state, query, category]);

  if (error) return <Notice tone="error">{error}</Notice>;
  if (!state) return <LoadingBlock />;

  const labelFor = (slug: string) => state.categories.find((c) => c.slug === slug)?.label ?? slug;
  const nextSort = state.items.reduce((m, i) => Math.max(m, i.sortOrder), 0) + 10;

  return (
    <div className="space-y-8">
      {!state.live && <DemoBanner />}

      <PageTitle
        title="Products"
        intro="Your rental catalogue. Changes appear on the website within seconds. Hide a piece to take it off the site without losing it."
        action={
          <Button onClick={() => setEditing({ item: null })} disabled={!state.live || state.categories.length === 0}>
            <Plus size={16} /> Add product
          </Button>
        }
      />

      {flash && <Notice tone="success">{flash}</Notice>}

      <div className="flex flex-col gap-3 sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">Search products</span>
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#1A1410]/35" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products"
            className="block min-h-11 w-full rounded-full border border-[#E8E0D8] bg-white pl-10 pr-4 text-sm focus:border-[#C9A96E] focus:outline-none"
          />
        </label>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by category"
          className="min-h-11 rounded-full border border-[#E8E0D8] bg-white px-4 text-sm focus:border-[#C9A96E] focus:outline-none"
        >
          <option value="all">All categories ({state.items.length})</option>
          {state.categories.map((c) => (
            <option key={c.slug} value={c.slug}>
              {c.label} ({state.items.filter((i) => i.category === c.slug).length})
            </option>
          ))}
        </select>
      </div>

      <ul className="divide-y divide-[#E8E0D8] overflow-hidden rounded-2xl border border-[#E8E0D8] bg-white">
        {visible.length === 0 && <li className="px-5 py-10 text-center text-sm text-[#1A1410]/50">No products match.</li>}
        {visible.map((item) => (
          <ItemRow key={item.id} item={item} categoryLabel={labelFor(item.category)} onOpen={() => setEditing({ item })} />
        ))}
      </ul>

      <CategoryManager
        categories={state.categories}
        items={state.items}
        readOnly={!state.live}
        onChanged={(msg) => {
          setFlash(msg);
          void reload();
        }}
      />

      {editing && (
        <ItemEditor
          item={editing.item}
          categories={state.categories}
          nextSort={nextSort}
          readOnly={!state.live}
          onClose={() => setEditing(null)}
          onSaved={(msg) => {
            setEditing(null);
            setFlash(msg);
            void reload();
          }}
        />
      )}
    </div>
  );
}

function ItemRow({
  item,
  categoryLabel,
  onOpen,
}: {
  item: RentalItemRecord;
  categoryLabel: string;
  onOpen: () => void;
}) {
  const onSale = isSaleLive(item, new Date());
  return (
    <li>
      <button type="button" onClick={onOpen} className="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-[#FAF7F4] sm:px-5">
        <span className="h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-[#E8E0D8] bg-[#FAF7F4]">
          {item.images[0] && <img src={item.images[0]} alt="" className="h-full w-full object-contain p-1" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="truncate text-sm font-semibold text-[#1A1410]">{item.name}</span>
            {item.status === 'hidden' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-[#1A1410]/8 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#1A1410]/60">
                <EyeOff size={10} /> Hidden
              </span>
            )}
            {onSale && (
              <span className="rounded-full bg-[#E2567A]/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#B23A5C]">
                Sale{item.saleEndsAt ? ` to ${formatDate(item.saleEndsAt)}` : ''}
              </span>
            )}
          </span>
          <span className="mt-0.5 block truncate text-xs text-[#1A1410]/50">
            {categoryLabel}
            {item.size ? ` · ${item.size}` : ''}
          </span>
        </span>
        <span className="shrink-0 text-right">
          <span className="block text-sm font-semibold text-[#1A1410]">
            {naira(onSale && item.salePrice !== null ? item.salePrice : item.price)}
          </span>
          {onSale && <s className="block text-xs text-[#1A1410]/40">{naira(item.price)}</s>}
        </span>
      </button>
    </li>
  );
}
