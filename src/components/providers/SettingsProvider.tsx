'use client';

import { createContext, useContext } from 'react';
import { DEFAULT_SETTINGS, type SiteSettings } from '@/lib/site-settings';
import { buildDefaultWhatsAppUrl, buildWhatsAppUrl } from '@/lib/whatsapp';

const SettingsContext = createContext<SiteSettings>(DEFAULT_SETTINGS);

/** Hands the owner-editable company info (loaded in the root layout) to client components. */
export function SettingsProvider({
  settings,
  children,
}: {
  settings: SiteSettings;
  children: React.ReactNode;
}) {
  return <SettingsContext.Provider value={settings}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SiteSettings {
  return useContext(SettingsContext);
}

/** WhatsApp helpers bound to the number set in /admin/settings. */
export function useWhatsApp() {
  const { whatsapp } = useSettings();
  return {
    phone: whatsapp,
    defaultUrl: buildDefaultWhatsAppUrl(whatsapp),
    urlFor: (message: string) => buildWhatsAppUrl(message, whatsapp),
  };
}
