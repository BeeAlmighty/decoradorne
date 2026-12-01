import { randomUUID } from 'node:crypto';
import { NextResponse } from 'next/server';
import { fail, withAdminDb } from '@/lib/admin-api';
import { IMAGE_BUCKET } from '@/lib/db';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/avif': 'avif',
};
const MAX_BYTES = 8 * 1024 * 1024;

/** Uploads one product photo to Supabase Storage and returns its public URL. */
export async function POST(request: Request) {
  return withAdminDb(async (db) => {
    const form = await request.formData().catch(() => null);
    const file = form?.get('file');
    if (!(file instanceof File)) return fail('No photo received.');
    const ext = TYPES[file.type];
    if (!ext) return fail('Use a JPG, PNG, WebP or AVIF photo.');
    if (file.size > MAX_BYTES) return fail('That photo is over 8 MB. Please use a smaller one.');

    const path = `items/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${ext}`;
    const { error } = await db.storage
      .from(IMAGE_BUCKET)
      .upload(path, Buffer.from(await file.arrayBuffer()), {
        contentType: file.type,
        cacheControl: '31536000',
        upsert: false,
      });
    if (error) return fail(`Upload failed: ${error.message}`, 500);

    const { data } = db.storage.from(IMAGE_BUCKET).getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl }, { status: 201 });
  });
}
