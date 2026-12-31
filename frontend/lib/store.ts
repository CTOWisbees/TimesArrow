'use client';
// What the visitor has ticked, shared by the desk, the custom page, the order form and the bottom bar.
import { useSyncExternalStore } from 'react';
import { flushSync } from 'react-dom';
import { isPile } from './site';

type State = {
  ids: string[];
  plan: string;
  picks: string[];
  /** Set once a request has gone: the sentence to show, and what was on the list. */
  sent: { line: string; ids: string[] } | null;
  open: string;
  formSeen: boolean;
  landed: boolean;
  /** Goes up on every "take me to the form", so choosing the same plan twice still moves the page. */
  nudge: number;
};
const START: State = {
  ids: [],
  plan: '',
  picks: [],
  sent: null,
  open: '',
  formSeen: false,
  landed: false,
  nudge: 0,
};
const KEY = 'ta-bucket';
let state: State | null = null;
const listeners = new Set<() => void>();

function saved(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter(x => typeof x === 'string') : [];
  } catch {
    return [];
  }
}
const get = () => (state ??= { ...START, ids: saved() });

export function set(change: Partial<State>) {
  state = { ...get(), ...change };
  if (change.ids)
    try {
      localStorage.setItem(KEY, JSON.stringify(change.ids));
    } catch {
      /* private mode: the list lasts for this visit */
    }
  listeners.forEach(l => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
export const useStore = () => useSyncExternalStore(subscribe, get, () => START);

export function toggle(slug: string) {
  const { ids } = get();
  set({ ids: ids.includes(slug) ? ids.filter(x => x !== slug) : [...ids, slug], sent: null, plan: '' });
}
export function pick(slug: string) {
  const { picks } = get();
  set({ picks: picks.includes(slug) ? picks.filter(x => x !== slug) : [...picks, slug] });
}
export const choosePlan = (code: string) => {
  const now = get();
  set({ plan: code, picks: now.plan === code ? now.picks : [], sent: null, nudge: now.nudge + 1 });
};

const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;

export function toForm() {
  document.getElementById('yours')?.scrollIntoView({ behavior: calm() ? 'instant' : 'smooth' });
  document.getElementById('ttl')?.focus({ preventScroll: true });
}

/** Moves around the home page: to a section, to the desk, or into a pile, whose top sheet grows into its checklist. */
export function go(to: string, push = true) {
  const last = get().open;
  const next = isPile(to) ? to : '';
  const url = !to || to === 'desk' ? '/' : `/#${to}`;
  if (push && location.pathname + location.hash !== url) history.pushState(null, '', url);

  const land = (behavior: ScrollBehavior) => {
    const section = !next && to && to !== 'desk' ? document.getElementById(to) : null;
    if (section) return section.scrollIntoView({ behavior });
    scrollTo({ top: 0, behavior });
    const focus = next
      ? document.querySelector<HTMLElement>('#sheet h1')
      : last
        ? document.querySelector<HTMLElement>(`.pile[data-open="${last}"]`)
        : null;
    focus?.focus({ preventScroll: true });
  };
  if (next === last) return land(calm() ? 'instant' : 'smooth');

  const swap = () => {
    flushSync(() => set({ open: next, landed: true }));
    land('instant');
  };
  const face = () => document.querySelector<HTMLElement>(`.pile[data-open="${next || last}"] .face`);
  const sheet = () => document.querySelector<HTMLElement>('#sheet');
  // growing only makes sense between a pile and its sheet, not from pile to pile or down to a section
  if (!document.startViewTransition || calm() || (next && last) || (to && !next && to !== 'desk'))
    return swap();
  const name = (el: HTMLElement | null, value: string) => {
    if (el) el.style.viewTransitionName = value;
  };
  name(next ? face() : sheet(), 'paper');
  document
    .startViewTransition(() => {
      name(next ? face() : sheet(), '');
      swap();
      name(next ? sheet() : face(), 'paper');
    })
    .finished.catch(() => {})
    .finally(() => {
      name(face(), '');
      name(sheet(), '');
    });
}
