'use client';

import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import type { SiteSettings } from '@/lib/site-settings';
import {
  Button,
  DemoBanner,
  Field,
  LoadingBlock,
  Notice,
  PageTitle,
  adminRequest,
  inputClass,
  useAdminState,
  useFlash,
} from './ui';

type Draft = Omit<SiteSettings, 'foundedYear' | 'rentalMinimumOrder'> & {
  foundedYear: string;
  rentalMinimumOrder: string;
};

function toDraft(s: SiteSettings): Draft {
  return { ...s, foundedYear: String(s.foundedYear), rentalMinimumOrder: String(s.rentalMinimumOrder) };
}

export function SettingsManager() {
  const { state, error, reload } = useAdminState();
  if (error) return <Notice tone="error">{error}</Notice>;
  if (!state) return <LoadingBlock />;
  // Keyed on the loaded settings so the form starts from the saved values.
  return <SettingsForm key={JSON.stringify(state.settings)} initial={state.settings} live={state.live} onSaved={reload} />;
}

function SettingsForm({ initial, live, onSaved }: { initial: SiteSettings; live: boolean; onSaved: () => Promise<void> }) {
  const [draft, setDraft] = useState<Draft>(() => toDraft(initial));
  const [formError, setFormError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useFlash();
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => setDraft((d) => ({ ...d, [key]: value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setBusy(true);
    const res = await adminRequest('/api/admin/settings', 'PUT', {
      ...draft,
      foundedYear: Number(draft.foundedYear),
      rentalMinimumOrder: Number(draft.rentalMinimumOrder.replace(/[^\d]/g, '')),
      stats: draft.stats.filter((s) => s.value.trim() && s.label.trim()),
    });
    setBusy(false);
    if (!res.ok) return setFormError(res.error);
    setFlash('Company info saved. The website is updated.');
    void onSaved();
  }

  return (
    <form onSubmit={save} className="space-y-8">
      {!live && <DemoBanner />}
      <PageTitle title="Company info" intro="Contact details and facts shown across the website: header, footer, WhatsApp buttons, About page and search results." />
      {flash && <Notice tone="success">{flash}</Notice>}

      <fieldset disabled={!live} className="space-y-8">
        <Section title="Contact">
          <Field label="WhatsApp number" hint="Every WhatsApp button goes here. Full international number, e.g. 2348103349288">
            <input required inputMode="tel" value={draft.whatsapp} onChange={(e) => set('whatsapp', e.target.value)} className={inputClass} />
          </Field>
          <Field label="Phone (as displayed)">
            <input required value={draft.phone} onChange={(e) => set('phone', e.target.value)} className={inputClass} placeholder="+234 810 334 9288" />
          </Field>
          <Field label="Email">
            <input required type="email" value={draft.email} onChange={(e) => set('email', e.target.value)} className={inputClass} />
          </Field>
          <Field label="Instagram link">
            <input required type="url" value={draft.instagram} onChange={(e) => set('instagram', e.target.value)} className={inputClass} />
          </Field>
          <Field label="City / area">
            <input required value={draft.location} onChange={(e) => set('location', e.target.value)} className={inputClass} placeholder="Lagos, Nigeria" />
          </Field>
          <Field label="Studio address" hint="Optional. Shown in the footer for pick-ups.">
            <input value={draft.address} onChange={(e) => set('address', e.target.value)} className={inputClass} />
          </Field>
        </Section>

        <Section title="About the business">
          <Field label="Tagline" className="sm:col-span-2">
            <input value={draft.tagline} onChange={(e) => set('tagline', e.target.value)} className={inputClass} />
          </Field>
          <Field label="Year founded">
            <input required inputMode="numeric" value={draft.foundedYear} onChange={(e) => set('foundedYear', e.target.value)} className={inputClass} />
          </Field>
          <Field label="Minimum rental order (₦)">
            <input required inputMode="numeric" value={draft.rentalMinimumOrder} onChange={(e) => set('rentalMinimumOrder', e.target.value)} className={inputClass} />
          </Field>
        </Section>

        <Section title="Headline numbers" intro="The stats on the home page and About page.">
          <div className="space-y-3 sm:col-span-2">
            {draft.stats.map((stat, i) => (
              <div key={i} className="flex items-end gap-3">
                <Field label="Number" className="w-28">
                  <input value={stat.value} onChange={(e) => set('stats', draft.stats.map((s, j) => (j === i ? { ...s, value: e.target.value } : s)))} className={inputClass} placeholder="500+" />
                </Field>
                <Field label="Label" className="flex-1">
                  <input value={stat.label} onChange={(e) => set('stats', draft.stats.map((s, j) => (j === i ? { ...s, label: e.target.value } : s)))} className={inputClass} placeholder="Events Adorned" />
                </Field>
                {draft.stats.length > 1 && (
                  <button type="button" aria-label="Remove this stat" onClick={() => set('stats', draft.stats.filter((_, j) => j !== i))} className="mb-0.5 flex h-11 w-11 items-center justify-center rounded-full text-[#1A1410]/45 hover:bg-[#1A1410]/5">
                    <X size={16} />
                  </button>
                )}
              </div>
            ))}
            {draft.stats.length < 4 && (
              <Button variant="ghost" onClick={() => set('stats', [...draft.stats, { value: '', label: '' }])}>
                <Plus size={15} /> Add a number
              </Button>
            )}
          </div>
        </Section>

        <Section title="Announcement strip" intro="Optional message across the top of every page, e.g. “Now booking December weddings”. Leave blank to hide it. Running promotions can add themselves here too.">
          <Field label="Message" className="sm:col-span-2">
            <input value={draft.announcement} maxLength={160} onChange={(e) => set('announcement', e.target.value)} className={inputClass} />
          </Field>
        </Section>
      </fieldset>

      {formError && <Notice tone="error">{formError}</Notice>}
      {live && (
        <div className="sticky bottom-4 flex justify-end">
          <Button type="submit" busy={busy} className="shadow-lg">
            Save company info
          </Button>
        </div>
      )}
    </form>
  );
}

function Section({ title, intro, children }: { title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#E8E0D8] bg-white p-5 sm:p-6">
      <h2 className="font-display text-2xl text-[#1A1410]">{title}</h2>
      {intro && <p className="mt-0.5 text-sm text-[#1A1410]/55">{intro}</p>}
      <div className="mt-5 grid gap-5 sm:grid-cols-2">{children}</div>
    </section>
  );
}
