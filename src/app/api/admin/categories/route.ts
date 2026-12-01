import { NextResponse } from 'next/server';
import { z } from 'zod';
import { dbError, fail, parseBody, refreshSite, withAdminDb } from '@/lib/admin-api';
import { slugify } from '@/lib/admin-types';

export const dynamic = 'force-dynamic';

const categorySchema = z.object({
  label: z.string().trim().min(2, 'Give the category a name').max(60),
  blurb: z.string().trim().max(200),
  sortOrder: z.number().int().min(0).max(10_000),
});

export async function POST(request: Request) {
  return withAdminDb(async (db) => {
    const body = await parseBody(request, categorySchema);
    if (!body.ok) return body.response;
    const slug = slugify(body.data.label);
    if (!slug) return fail('The name needs at least one letter or number.');
    const { error } = await db.from('rental_categories').insert({
      slug,
      label: body.data.label,
      blurb: body.data.blurb,
      sort_order: body.data.sortOrder,
    });
    if (error) return dbError(error, 'category');
    refreshSite();
    return NextResponse.json({ slug }, { status: 201 });
  });
}

/** Renames / re-describes a category. The slug (used by items) never changes. */
export async function PATCH(request: Request) {
  return withAdminDb(async (db) => {
    const slug = new URL(request.url).searchParams.get('slug');
    if (!slug) return fail('Missing category.');
    const body = await parseBody(request, categorySchema);
    if (!body.ok) return body.response;
    const { error } = await db
      .from('rental_categories')
      .update({ label: body.data.label, blurb: body.data.blurb, sort_order: body.data.sortOrder })
      .eq('slug', slug);
    if (error) return dbError(error, 'category');
    refreshSite();
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(request: Request) {
  return withAdminDb(async (db) => {
    const slug = new URL(request.url).searchParams.get('slug');
    if (!slug) return fail('Missing category.');
    const { count } = await db
      .from('rental_items')
      .select('id', { count: 'exact', head: true })
      .eq('category', slug);
    if (count && count > 0) {
      return fail(`Move or delete the ${count} item(s) in this category first.`, 409);
    }
    const { error } = await db.from('rental_categories').delete().eq('slug', slug);
    if (error) return dbError(error, 'category');
    refreshSite();
    return NextResponse.json({ ok: true });
  });
}
