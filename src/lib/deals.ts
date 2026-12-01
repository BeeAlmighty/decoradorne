/**
 * Discounts. Pure functions, safe on client and server.
 *
 * Two kinds of discount, both set from /admin:
 *  - a per-item SALE PRICE, optionally with an end date;
 *  - a PROMOTION: N% off everything, or off one category, between two dates.
 * When several apply, the customer gets the lowest price, never a stack.
 */
import type { RentalItem } from './rentals';

export interface Promotion {
  id: string;
  title: string;
  /** Whole percent, 1–90. */
  percentOff: number;
  /** Category slug, or null for the whole catalogue. */
  category: string | null;
  startsAt: string | null;
  endsAt: string | null;
  active: boolean;
  /** Show the title in the strip at the top of every page while it runs. */
  showBanner: boolean;
}

/** An item as stored and edited in the admin. */
export interface RentalItemRecord {
  id: string;
  slug: string;
  name: string;
  category: string;
  price: number;
  salePrice: number | null;
  saleEndsAt: string | null;
  images: string[];
  size: string | null;
  note: string | null;
  description: string;
  status: 'active' | 'hidden';
  sortOrder: number;
}

export function isPromotionLive(p: Promotion, now: Date): boolean {
  if (!p.active) return false;
  if (p.startsAt && new Date(p.startsAt) > now) return false;
  if (p.endsAt && new Date(p.endsAt) <= now) return false;
  return true;
}

export function isSaleLive(record: Pick<RentalItemRecord, 'price' | 'salePrice' | 'saleEndsAt'>, now: Date): boolean {
  if (record.salePrice === null || record.salePrice >= record.price) return false;
  if (record.saleEndsAt && new Date(record.saleEndsAt) <= now) return false;
  return true;
}

/** Applies the best live deal to an item and returns the public shape. */
export function priceItem(record: RentalItemRecord, promotions: Promotion[], now: Date): RentalItem {
  const base: RentalItem = {
    slug: record.slug,
    name: record.name,
    category: record.category,
    price: record.price,
    images: record.images,
    description: record.description,
    ...(record.size ? { size: record.size } : {}),
    ...(record.note ? { note: record.note } : {}),
  };

  let best = record.price;
  let label: string | undefined;

  if (isSaleLive(record, now) && record.salePrice !== null) {
    best = record.salePrice;
    label = 'Sale';
  }

  for (const p of promotions) {
    if (!isPromotionLive(p, now)) continue;
    if (p.category !== null && p.category !== record.category) continue;
    const discounted = Math.round((record.price * (100 - p.percentOff)) / 100);
    if (discounted < best) {
      best = discounted;
      label = `${p.percentOff}% off`;
    }
  }

  if (best >= record.price) return base;
  return { ...base, price: best, compareAtPrice: record.price, dealLabel: label };
}
