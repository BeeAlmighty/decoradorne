import { NextResponse } from 'next/server';
import { z } from 'zod';
import { dbError, fail, parseBody, refreshSite, withAdminDb } from '@/lib/admin-api';
import { itemFromRow, type ItemRow } from '@/lib/catalogue';
import { slugify } from '@/lib/admin-types';

export const dynamic = 'force-dynamic';

const imagePath = z
  .string()
  .trim()
  .refine((v) => v.startsWith('/') || v.startsWith('https://'), 'Image must be an uploaded photo or a site path');

const naira = z.number().int().min(0).max(100_000_000);

const itemSchema = z.object({
  name: z.string().trim().min(2, 'Give the item a name').max(120),
  slug: z.string().trim().max(80).optional(),
  category: z.string().trim().min(1, 'Choose a category'),
  price: naira,
  salePrice: naira.nullable(),
  saleEndsAt: z.string().datetime({ offset: true }).nullable(),
  images: z.array(imagePath).max(8),
  size: z.string().trim().max(80).nullable(),
  note: z.string().trim().max(200).nullable(),
  description: z.string().trim().max(1000),
  status: z.enum(['active', 'hidden']),
  sortOrder: z.number().int().min(0).max(100_000),
});

function toRow(data: z.infer<typeof itemSchema>) {
  return {
    name: data.name,
    slug: slugify(data.slug || data.name),
    category: data.category,
    price: data.price,
    // A "sale" at or above the normal price is meaningless — store none.
    sale_price: data.salePrice !== null && data.salePrice < data.price ? data.salePrice : null,
    sale_ends_at: data.salePrice !== null ? data.saleEndsAt : null,
    images: data.images,
    size: data.size || null,
    note: data.note || null,
    description: data.description,
    status: data.status,
    sort_order: data.sortOrder,
    updated_at: new Date().toISOString(),
  };
}

export async function POST(request: Request) {
  return withAdminDb(async (db) => {
    const body = await parseBody(request, itemSchema);
    if (!body.ok) return body.response;
    const row = toRow(body.data);
    if (!row.slug) return fail('The name needs at least one letter or number.');
    const { data, error } = await db.from('rental_items').insert(row).select().single();
    if (error) return dbError(error, 'item');
    refreshSite();
    return NextResponse.json(itemFromRow(data as ItemRow), { status: 201 });
  });
}

export async function PATCH(request: Request) {
  return withAdminDb(async (db) => {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return fail('Missing item id.');
    const body = await parseBody(request, itemSchema);
    if (!body.ok) return body.response;
    const row = toRow(body.data);
    if (!row.slug) return fail('The name needs at least one letter or number.');
    const { data, error } = await db.from('rental_items').update(row).eq('id', id).select().single();
    if (error) return dbError(error, 'item');
    refreshSite();
    return NextResponse.json(itemFromRow(data as ItemRow));
  });
}

export async function DELETE(request: Request) {
  return withAdminDb(async (db) => {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return fail('Missing item id.');
    const { error } = await db.from('rental_items').delete().eq('id', id);
    if (error) return dbError(error, 'item');
    refreshSite();
    return NextResponse.json({ ok: true });
  });
}
