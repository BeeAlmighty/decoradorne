import { NextResponse } from 'next/server';
import { z } from 'zod';
import { dbError, fail, parseBody, refreshSite, withAdminDb } from '@/lib/admin-api';

export const dynamic = 'force-dynamic';

const promotionSchema = z
  .object({
    title: z.string().trim().min(3, 'Give the promotion a title customers will see').max(120),
    percentOff: z.number().int().min(1, 'At least 1% off').max(90, 'At most 90% off'),
    category: z.string().trim().min(1).nullable(),
    startsAt: z.string().datetime({ offset: true }).nullable(),
    endsAt: z.string().datetime({ offset: true }).nullable(),
    active: z.boolean(),
    showBanner: z.boolean(),
  })
  .refine((p) => !p.startsAt || !p.endsAt || new Date(p.endsAt) > new Date(p.startsAt), {
    message: 'The end date must be after the start date',
    path: ['endsAt'],
  });

function toRow(p: z.infer<typeof promotionSchema>) {
  return {
    title: p.title,
    percent_off: p.percentOff,
    category: p.category,
    starts_at: p.startsAt,
    ends_at: p.endsAt,
    active: p.active,
    show_banner: p.showBanner,
  };
}

export async function POST(request: Request) {
  return withAdminDb(async (db) => {
    const body = await parseBody(request, promotionSchema);
    if (!body.ok) return body.response;
    const { error } = await db.from('promotions').insert(toRow(body.data));
    if (error) return dbError(error, 'promotion');
    refreshSite();
    return NextResponse.json({ ok: true }, { status: 201 });
  });
}

export async function PATCH(request: Request) {
  return withAdminDb(async (db) => {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return fail('Missing promotion id.');
    const body = await parseBody(request, promotionSchema);
    if (!body.ok) return body.response;
    const { error } = await db.from('promotions').update(toRow(body.data)).eq('id', id);
    if (error) return dbError(error, 'promotion');
    refreshSite();
    return NextResponse.json({ ok: true });
  });
}

export async function DELETE(request: Request) {
  return withAdminDb(async (db) => {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return fail('Missing promotion id.');
    const { error } = await db.from('promotions').delete().eq('id', id);
    if (error) return dbError(error, 'promotion');
    refreshSite();
    return NextResponse.json({ ok: true });
  });
}
