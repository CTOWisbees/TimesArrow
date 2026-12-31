'use client';
import { createContext, useContext } from 'react';
import { PILES, words, type Site } from '@/lib/site';

const Context = createContext<Site | null>(null);
export const SiteProvider = Context.Provider;
export function useSite() {
  const site = useContext(Context);
  if (!site) throw new Error('useSite needs the public layout');
  return site;
}

/** The piles that have something in them, with the wording and services from the admin portal. */
export function usePiles() {
  const site = useSite();
  return PILES.map(p => ({
    ...p,
    name: words(site, `home.name_${p.id}`),
    ask: words(site, `home.ask_${p.id}`),
    items: site.services.filter(s => s.pile === p.id),
  })).filter(p => p.items.length);
}
