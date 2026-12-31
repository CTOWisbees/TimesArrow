'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { api } from '@/lib/admin';
import { flipTheme, useDark } from '@/lib/theme';
import { useAdmin } from './context';

const LINKS = [
  ['requests', 'Requests'],
  ['messages', 'Messages'],
  ['services', 'Services'],
  ['plans', 'Plans'],
  ['pages', 'Pages'],
  ['pictures', 'Pictures and video'],
  ['settings', 'Settings'],
] as const;

export function Side() {
  const path = usePathname();
  const { counts, email, toast } = useAdmin();
  const nav = useRef<HTMLElement>(null);
  const dark = useDark();
  useEffect(() => {
    if (innerWidth <= 860)
      nav.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [path]);
  const leave = () =>
    api('POST', 'logout').then(
      () => location.assign('/admin/login'),
      () => toast('You are still signed in. Please try again.'),
    );
  return (
    <nav className="side" aria-label="Admin sections" ref={nav}>
      <div className="logo">TimesArrow</div>
      <p>{email}</p>
      {LINKS.map(([id, name]) => (
        <Link key={id} href={`/admin/${id}`} aria-current={path === `/admin/${id}` ? 'page' : undefined}>
          {name}
          {(id === 'requests' || id === 'messages') && counts[id] > 0 && (
            <span className="n">
              {counts[id]}
              <span className="sr"> waiting</span>
            </span>
          )}
        </Link>
      ))}
      <div className="end">
        <button type="button" aria-pressed={dark} onClick={flipTheme}>
          Dark mode
        </button>
        <a href="/" target="_blank" rel="noopener">
          View public site
        </a>
        <button type="button" onClick={leave}>
          Sign out
        </button>
      </div>
    </nav>
  );
}
