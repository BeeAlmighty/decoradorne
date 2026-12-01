import { NextResponse } from 'next/server';
import { adminGuard } from '@/lib/admin-auth';
import { getDb } from '@/lib/db';
import {
  categoryFromRow,
  itemFromRow,
  promotionFromRow,
  seedItemRecords,
  type CategoryRow,
  type ItemRow,
  type PromotionRow,
} from '@/lib/catalogue';
import { RENTAL_CATEGORIES } from '@/lib/rentals';
import { DEFAULT_SETTINGS, mergeSettings } from '@/lib/site-settings';
import type { AdminState } from '@/lib/admin-types';

export const dynamic = 'force-dynamic';

/** Everything the dashboard edits, including hidden items and ended promotions. */
export async function GET() {
  const denied = await adminGuard();
  if (denied) return denied;

  const db = getDb();
  if (!db) {
    const demo: AdminState = {
      live: false,
      items: seedItemRecords(),
      categories: RENTAL_CATEGORIES.map((c, i) => ({ ...c, sortOrder: i })),
      promotions: [],
      settings: DEFAULT_SETTINGS,
    };
    return NextResponse.json(demo);
  }

  const [cats, items, promos, settings] = await Promise.all([
    db.from('rental_categories').select('*').order('sort_order').order('label'),
    db.from('rental_items').select('*').order('sort_order').order('name'),
    db.from('promotions').select('*').order('created_at', { ascending: false }),
    db.from('site_settings').select('data').eq('id', 1).maybeSingle(),
  ]);
  const failed = cats.error ?? items.error ?? promos.error ?? settings.error;
  if (failed) {
    return NextResponse.json(
      {
        error: `Database error: ${failed.message}. Has supabase/migrations/0001_admin.sql been run?`,
      },
      { status: 500 },
    );
  }

  const state: AdminState = {
    live: true,
    items: (items.data as ItemRow[]).map(itemFromRow),
    categories: (cats.data as CategoryRow[]).map((r) => ({
      ...categoryFromRow(r),
      sortOrder: r.sort_order,
    })),
    promotions: (promos.data as PromotionRow[]).map(promotionFromRow),
    settings: mergeSettings((settings.data as { data: unknown } | null)?.data),
  };
  return NextResponse.json(state);
}
