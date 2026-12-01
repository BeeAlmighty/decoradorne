/**
 * Company info the owner can edit from /admin/settings.
 *
 * Client-safe: no server imports. The values below are the defaults, used
 * until the database is connected and for any field the owner leaves blank.
 */
import {
  BUSINESS_EMAIL,
  BUSINESS_IG,
  BUSINESS_LOCATION,
  BUSINESS_PHONE,
  BUSINESS_TAGLINE,
  FOUNDED_YEAR,
  STATS,
  WA_PHONE,
} from './constants';

export interface SiteStat {
  value: string;
  label: string;
}

export interface SiteSettings {
  tagline: string;
  /** Digits only, international format, e.g. 2348103349288. */
  whatsapp: string;
  /** Display phone, e.g. +234 810 334 9288. */
  phone: string;
  email: string;
  instagram: string;
  location: string;
  /** Studio address for pick-ups. Optional. */
  address: string;
  foundedYear: number;
  stats: SiteStat[];
  /** Minimum rental order in Naira. */
  rentalMinimumOrder: number;
  /** Optional strip at the top of every page. Empty = hidden. */
  announcement: string;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  tagline: BUSINESS_TAGLINE,
  whatsapp: WA_PHONE,
  phone: BUSINESS_PHONE,
  email: BUSINESS_EMAIL,
  instagram: BUSINESS_IG,
  location: BUSINESS_LOCATION,
  address: '',
  foundedYear: FOUNDED_YEAR,
  stats: STATS.map((s) => ({ value: s.value, label: s.label })),
  rentalMinimumOrder: 50000,
  announcement: '',
};

/** Merges a stored (possibly partial or stale) settings object over the defaults. */
export function mergeSettings(stored: unknown): SiteSettings {
  if (!stored || typeof stored !== 'object') return DEFAULT_SETTINGS;
  const s = stored as Partial<Record<keyof SiteSettings, unknown>>;
  const str = (v: unknown, fallback: string) =>
    typeof v === 'string' && v.trim() !== '' ? v.trim() : fallback;
  const num = (v: unknown, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? v : fallback;

  const stats = Array.isArray(s.stats)
    ? s.stats
        .filter(
          (x): x is SiteStat =>
            !!x &&
            typeof x === 'object' &&
            typeof (x as SiteStat).value === 'string' &&
            typeof (x as SiteStat).label === 'string' &&
            (x as SiteStat).value.trim() !== '',
        )
        .map((x) => ({ value: x.value.trim(), label: x.label.trim() }))
    : [];

  return {
    tagline: str(s.tagline, DEFAULT_SETTINGS.tagline),
    whatsapp: str(s.whatsapp, DEFAULT_SETTINGS.whatsapp).replace(/\D/g, ''),
    phone: str(s.phone, DEFAULT_SETTINGS.phone),
    email: str(s.email, DEFAULT_SETTINGS.email),
    instagram: str(s.instagram, DEFAULT_SETTINGS.instagram),
    location: str(s.location, DEFAULT_SETTINGS.location),
    // Address and announcement may legitimately be blank.
    address: typeof s.address === 'string' ? s.address.trim() : '',
    foundedYear: num(s.foundedYear, DEFAULT_SETTINGS.foundedYear),
    stats: stats.length > 0 ? stats : DEFAULT_SETTINGS.stats,
    rentalMinimumOrder: num(s.rentalMinimumOrder, DEFAULT_SETTINGS.rentalMinimumOrder),
    announcement: typeof s.announcement === 'string' ? s.announcement.trim() : '',
  };
}
