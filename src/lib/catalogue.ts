/**
 * Server-side reads for everything the owner can edit: rental items,
 * categories, promotions, and company info.
 *
 * Reads are cached under the 'site' tag; every admin save calls
 * revalidatePath('/', 'layout'), which refreshes them. If the database is not
 * configured, or a query fails (e.g. the migration has not been run yet), the
 * site falls back to the static seed data so it never goes blank.
 */
import { unstable_cache } from 'next/cache';
import { getDb } from './db';
import { RENTAL_CATEGORIES, RENTAL_ITEMS, type RentalCategory, type RentalItem } from './rentals';
import { DEFAULT_SETTINGS, mergeSettings, type SiteSettings } from './site-settings';
import { isPromotionLive, priceItem, type Promotion, type RentalItemRecord } from './deals';

// ── Row mappers (also used by the admin API) ─────────────────────────────

export interface ItemRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  sale_price: number | null;
  sale_ends_at: string | null;
  images: string[] | null;
  size: string | null;
  note: string | null;
  description: string | null;
  status: string;
  sort_order: number;
}

export interface CategoryRow {
  slug: string;
  label: string;
  blurb: string | null;
  sort_order: number;
}

export interface PromotionRow {
  id: string;
  title: string;
  percent_off: number;
  category: string | null;
  starts_at: string | null;
  ends_at: string | null;
  active: boolean;
  show_banner: boolean;
}

export function itemFromRow(r: ItemRow): RentalItemRecord {
  return {
    id: r.id,
    slug: r.slug,
    name: r.name,
    category: r.category,
    price: r.price,
    salePrice: r.sale_price,
    saleEndsAt: r.sale_ends_at,
    images: r.images ?? [],
    size: r.size,
    note: r.note,
    description: r.description ?? '',
    status: r.status === 'hidden' ? 'hidden' : 'active',
    sortOrder: r.sort_order,
  };
}

export function categoryFromRow(r: CategoryRow): RentalCategory {
  return { slug: r.slug, label: r.label, blurb: r.blurb ?? '' };
}

export function promotionFromRow(r: PromotionRow): Promotion {
  return {
    id: r.id,
    title: r.title,
    percentOff: r.percent_off,
    category: r.category,
    startsAt: r.starts_at,
    endsAt: r.ends_at,
    active: r.active,
    showBanner: r.show_banner,
  };
}

/** The static seed catalogue, as admin records (demo mode). */
export function seedItemRecords(): RentalItemRecord[] {
  return RENTAL_ITEMS.map((item, i) => ({
    id: item.slug,
    slug: item.slug,
    name: item.name,
    category: item.category,
    price: item.price,
    salePrice: null,
    saleEndsAt: null,
    images: item.images,
    size: item.size ?? null,
    note: item.note ?? null,
    description: item.description,
    status: 'active',
    sortOrder: i,
  }));
}

// ── Raw (cached) loads ───────────────────────────────────────────────────

interface RawSite {
  categories: RentalCategory[];
  items: RentalItemRecord[];
  promotions: Promotion[];
  settings: SiteSettings;
  live: boolean;
}

const FALLBACK: RawSite = {
  categories: RENTAL_CATEGORIES,
  items: seedItemRecords(),
  promotions: [],
  settings: DEFAULT_SETTINGS,
  live: false,
};

const loadRawSite = unstable_cache(
  async (): Promise<RawSite> => {
    const db = getDb();
    if (!db) return FALLBACK;
    try {
      const [cats, items, promos, settings] = await Promise.all([
        db.from('rental_categories').select('*').order('sort_order').order('label'),
        db.from('rental_items').select('*').eq('status', 'active').order('sort_order').order('name'),
        db.from('promotions').select('*').eq('active', true),
        db.from('site_settings').select('data').eq('id', 1).maybeSingle(),
      ]);
      const failed = cats.error ?? items.error ?? promos.error ?? settings.error;
      if (failed) throw new Error(failed.message);
      return {
        categories: (cats.data as CategoryRow[]).map(categoryFromRow),
        items: (items.data as ItemRow[]).map(itemFromRow),
        promotions: (promos.data as PromotionRow[]).map(promotionFromRow),
        settings: mergeSettings((settings.data as { data: unknown } | null)?.data),
        live: true,
      };
    } catch (err) {
      console.error('[catalogue] database read failed, serving the static catalogue:', err);
      return FALLBACK;
    }
  },
  ['decor-site-v1'],
  // Promotions start and end on a clock, so re-read at least hourly even if
  // nobody saves anything in the admin.
  { tags: ['site'], revalidate: 3600 },
);

// ── Public API ───────────────────────────────────────────────────────────

export interface Catalogue {
  categories: RentalCategory[];
  /** Active items with live deals applied. Empty categories are dropped. */
  items: RentalItem[];
  minimumOrder: number;
  priceMin: number;
  priceMax: number;
}

export async function getCatalogue(): Promise<Catalogue> {
  const raw = await loadRawSite();
  const now = new Date();
  const items = raw.items.map((r) => priceItem(r, raw.promotions, now));
  const used = new Set(items.map((i) => i.category));
  const prices = items.map((i) => i.price);
  return {
    categories: raw.categories.filter((c) => used.has(c.slug)),
    items,
    minimumOrder: raw.settings.rentalMinimumOrder,
    priceMin: prices.length ? Math.min(...prices) : 0,
    priceMax: prices.length ? Math.max(...prices) : 0,
  };
}

export async function getSiteSettings(): Promise<SiteSettings> {
  return (await loadRawSite()).settings;
}

/** Text for the strip at the top of the page: the announcement plus live promotions. */
export async function getBannerMessages(): Promise<string[]> {
  const raw = await loadRawSite();
  const now = new Date();
  const promos = raw.promotions
    .filter((p) => p.showBanner && isPromotionLive(p, now))
    .map((p) => p.title);
  return [raw.settings.announcement, ...promos].filter((m) => m.trim() !== '');
}
