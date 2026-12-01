import { NextResponse } from 'next/server';
import { z } from 'zod';
import { parseBody, refreshSite, withAdminDb } from '@/lib/admin-api';
import { mergeSettings } from '@/lib/site-settings';

export const dynamic = 'force-dynamic';

const settingsSchema = z.object({
  tagline: z.string().trim().max(120),
  whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/\D/g, ''))
    .refine((v) => v.length >= 10 && v.length <= 15, 'WhatsApp number: use the full international number, e.g. 2348103349288'),
  phone: z.string().trim().min(7, 'Add a phone number').max(30),
  email: z.string().trim().email('That email address does not look right'),
  instagram: z.string().trim().url('Instagram: paste the full link, e.g. https://instagram.com/decor_adorne'),
  location: z.string().trim().min(2).max(80),
  address: z.string().trim().max(200),
  foundedYear: z.number().int().min(1950).max(2100),
  stats: z
    .array(z.object({ value: z.string().trim().min(1).max(12), label: z.string().trim().min(1).max(40) }))
    .min(1, 'Keep at least one stat')
    .max(4),
  rentalMinimumOrder: z.number().int().min(0).max(100_000_000),
  announcement: z.string().trim().max(160),
});

export async function PUT(request: Request) {
  return withAdminDb(async (db) => {
    const body = await parseBody(request, settingsSchema);
    if (!body.ok) return body.response;
    const settings = mergeSettings(body.data);
    const { error } = await db
      .from('site_settings')
      .upsert({ id: 1, data: settings, updated_at: new Date().toISOString() });
    if (error) throw new Error(error.message);
    refreshSite();
    return NextResponse.json(settings);
  });
}
