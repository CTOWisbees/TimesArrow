'use client';
import { useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();
const isDark = () => document.documentElement.dataset.theme === 'dark';

export const useDark = () =>
  useSyncExternalStore(
    l => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    isDark,
    () => false,
  );

export function flipTheme() {
  const on = !isDark();
  if (on) document.documentElement.dataset.theme = 'dark';
  else delete document.documentElement.dataset.theme;
  try {
    localStorage.setItem('ta-theme', on ? 'dark' : 'light');
  } catch {
    /* lasts for this visit */
  }
  listeners.forEach(l => l());
}
