/** Shapes the admin API returns. Client-safe. */
import type { Promotion, RentalItemRecord } from './deals';
import type { SiteSettings } from './site-settings';

export interface AdminCategory {
  slug: string;
  label: string;
  blurb: string;
  sortOrder: number;
}

export interface AdminState {
  /** false = demo mode (no database): everything is read-only. */
  live: boolean;
  items: RentalItemRecord[];
  categories: AdminCategory[];
  promotions: Promotion[];
  settings: SiteSettings;
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}
