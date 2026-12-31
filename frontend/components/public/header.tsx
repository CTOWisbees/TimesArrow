'use client';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Lamp } from '../lamp';
import { SECTIONS, words } from '@/lib/site';
import { Go, samePageToTop } from './go';
import { useSite } from './site-context';

export function Header() {
  const [open, setOpen] = useState(false);
  const [drop, setDrop] = useState(false);
  const services = useRef<HTMLButtonElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const path = usePathname();
  const show = useSearchParams().get('show');
  const site = useSite();
  const at = (side: string) =>
    path === '/custom' && side === (SECTIONS.find(s => s.side === show)?.side ?? '')
      ? ('page' as const)
      : undefined;
  useEffect(() => {
    if (!open && !drop) return;
    const close = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (drop) {
        setDrop(false);
        services.current?.focus();
      } else {
        setOpen(false);
        burger.current?.focus();
      }
    };
    // a click or a Tab that lands elsewhere closes what is open
    const away = (e: Event) => {
      const at = e.target as Element;
      if (!at.closest('.drop')) setDrop(false);
      if (!at.closest('header')) setOpen(false);
    };
    addEventListener('keydown', close);
    addEventListener('pointerdown', away);
    addEventListener('focusin', away);
    return () => {
      removeEventListener('keydown', close);
      removeEventListener('pointerdown', away);
      removeEventListener('focusin', away);
    };
  }, [open, drop]);
  return (
    <header>
      <Go to="desk" className="logo">
        TimesArrow
      </Go>
      <nav
        id="menu"
        aria-label="Main"
        onClick={e => {
          samePageToTop(e);
          if ((e.target as Element).closest('a')) {
            setOpen(false);
            setDrop(false);
          }
        }}
      >
        <div className="drop">
          <button
            type="button"
            ref={services}
            aria-expanded={drop}
            aria-controls="kinds"
            onClick={() => setDrop(!drop)}
          >
            Services
            <svg viewBox="0 0 13 9" aria-hidden="true">
              <path d="M1.500 2l5 5 5-5" />
            </svg>
          </button>
          <div id="kinds">
            {SECTIONS.map((s, i) => (
              <Link
                key={s.side}
                href={`/custom?show=${s.side}`}
                aria-current={at(s.side)}
                style={{ '--c': `var(--${i ? 'blue' : 'canary'})` } as CSSProperties}
              >
                {words(site, s.name)}
              </Link>
            ))}
          </div>
        </div>
        <Go to="plans">Plans</Go>
        <Link href="/custom" aria-current={at('')}>
          Build your own
        </Link>
        <Go to="about">About</Go>
        <Go to="contact">Contact</Go>
      </nav>
      <button
        id="burger"
        type="button"
        ref={burger}
        aria-expanded={open}
        aria-controls="menu"
        onClick={() => setOpen(!open)}
      >
        {open ? 'Close' : 'Menu'}
      </button>
      <Lamp />
    </header>
  );
}
