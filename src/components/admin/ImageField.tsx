'use client';

/* eslint-disable @next/next/no-img-element -- admin previews of arbitrary uploaded URLs */
import { useRef, useState } from 'react';
import { ArrowLeft, ImagePlus, Loader2, X } from 'lucide-react';

/** Photo list editor: upload from phone/computer, remove, and pick the cover (first) photo. */
export function ImageField({
  images,
  onChange,
  disabled,
}: {
  images: string[];
  onChange: (next: string[]) => void;
  disabled: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    setError(null);
    const added: string[] = [];
    for (const file of Array.from(files)) {
      const form = new FormData();
      form.append('file', file);
      const res = await fetch('/api/admin/upload', { method: 'POST', body: form }).catch(() => null);
      const json = (await res?.json().catch(() => ({}))) as { url?: string; error?: string } | undefined;
      if (!res?.ok || !json?.url) {
        setError(json?.error ?? 'Upload failed — try again.');
        break;
      }
      added.push(json.url);
    }
    onChange([...images, ...added].slice(0, 8));
    setUploading(false);
    if (input.current) input.current.value = '';
  }

  return (
    <div>
      <div className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {images.map((src, i) => (
          <div key={src} className="group relative aspect-square overflow-hidden rounded-xl border border-[#E8E0D8] bg-[#FAF7F4]">
            <img src={src} alt="" className="h-full w-full object-contain p-1.5" />
            {i === 0 && (
              <span className="absolute left-1.5 top-1.5 rounded-full bg-[#1A1410] px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-[#FAF7F4]">
                Cover
              </span>
            )}
            {!disabled && (
              <div className="absolute right-1 top-1 flex gap-1">
                {i > 0 && (
                  <button
                    type="button"
                    title="Make this the cover photo"
                    aria-label="Make this the cover photo"
                    onClick={() => onChange([src, ...images.filter((x) => x !== src)])}
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#1A1410] shadow"
                  >
                    <ArrowLeft size={14} />
                  </button>
                )}
                <button
                  type="button"
                  title="Remove photo"
                  aria-label="Remove photo"
                  onClick={() => onChange(images.filter((x) => x !== src))}
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-[#B3261E] shadow"
                >
                  <X size={14} />
                </button>
              </div>
            )}
          </div>
        ))}
        {!disabled && images.length < 8 && (
          <button
            type="button"
            onClick={() => input.current?.click()}
            disabled={uploading}
            className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#E8E0D8] text-xs text-[#1A1410]/50 hover:border-[#C9A96E] hover:text-[#1A1410]"
          >
            {uploading ? <Loader2 size={18} className="animate-spin" /> : <ImagePlus size={18} />}
            {uploading ? 'Uploading…' : 'Add photo'}
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        hidden
        onChange={(e) => void upload(e.target.files)}
      />
      {error && <p className="mt-2 text-xs text-[#B3261E]">{error}</p>}
    </div>
  );
}
