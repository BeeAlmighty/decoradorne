'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { ExternalLink, LogOut, Package, Percent, Store } from 'lucide-react';

const NAV = [
  { href: '/admin', label: 'Products', icon: Package },
  { href: '/admin/promotions', label: 'Discounts', icon: Percent },
  { href: '/admin/settings', label: 'Company info', icon: Store },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);

  async function logout() {
    setLeaving(true);
    await fetch('/api/admin/login', { method: 'DELETE' }).catch(() => null);
    router.replace('/admin/login');
  }

  return (
    <div className="min-h-screen bg-[#FAF7F4]">
      <header className="sticky top-0 z-40 border-b border-[#E8E0D8] bg-[#FAF7F4]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link href="/admin" className="flex items-baseline gap-2">
            <span className="font-display text-xl text-[#1A1410]">Decor Adorne</span>
            <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#C9A96E]">
              Admin
            </span>
          </Link>
          <div className="ml-auto flex items-center gap-1">
            <a
              href="/rentals"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#1A1410]/60 hover:text-[#1A1410]"
            >
              <ExternalLink size={14} /> <span className="hidden sm:inline">View site</span>
            </a>
            <button
              type="button"
              onClick={logout}
              disabled={leaving}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-medium text-[#1A1410]/60 hover:text-[#1A1410]"
            >
              <LogOut size={14} /> <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 pb-2 sm:px-5" aria-label="Admin sections">
          {NAV.map(({ href, label, icon: Icon }) => {
            const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? 'page' : undefined}
                className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${
                  active ? 'bg-[#1A1410] text-[#FAF7F4]' : 'text-[#1A1410]/60 hover:bg-[#1A1410]/5 hover:text-[#1A1410]'
                }`}
              >
                <Icon size={15} /> {label}
              </Link>
            );
          })}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">{children}</main>
    </div>
  );
}
