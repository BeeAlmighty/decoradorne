import Link from 'next/link';
import { Sparkles } from 'lucide-react';

/**
 * Thin strip at the very top of the page carrying the owner's announcement and
 * any live promotion marked "show in banner" (both set in /admin). Lives inside
 * the fixed navbar header and collapses once the visitor scrolls.
 */
export function AnnouncementBar({ messages, hidden }: { messages: string[]; hidden: boolean }) {
  if (messages.length === 0) return null;
  return (
    <div
      className={`relative pointer-events-auto bg-[#1A1410] text-[#FAF7F4] overflow-hidden transition-[max-height,opacity] duration-300 ${
        hidden ? 'max-h-0 opacity-0' : 'max-h-16 opacity-100'
      }`}
      aria-hidden={hidden}
    >
      <Link
        href="/rentals"
        tabIndex={hidden ? -1 : 0}
        className="max-w-7xl mx-auto px-5 sm:px-8 py-2 flex items-center justify-center gap-2 text-[11px] sm:text-xs tracking-wide text-center hover:text-[#C9A96E] transition-colors"
      >
        <Sparkles size={12} className="shrink-0 text-[#C9A96E]" aria-hidden="true" />
        <span>{messages.join('  ·  ')}</span>
      </Link>
    </div>
  );
}
