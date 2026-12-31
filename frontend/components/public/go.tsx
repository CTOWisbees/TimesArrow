'use client';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { go } from '@/lib/store';

/** A link to a place on the home page. It also works from other pages, and while a pile is open. */
export function Go({ to, className, children }: { to: string; className?: string; children: ReactNode }) {
  return (
    <Link
      href={to === 'desk' ? '/' : `/#${to}`}
      className={className}
      onClick={e => {
        if (location.pathname !== '/' || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        go(to);
      }}
    >
      {children}
    </Link>
  );
}

/** A link to the page you are already on goes back to its top, so it never looks dead. */
export const samePageToTop = (e: React.MouseEvent) => {
  const a = (e.target as Element).closest('a');
  if (
    a &&
    !a.hash &&
    a.pathname + a.search === location.pathname + location.search &&
    a.origin === location.origin
  )
    scrollTo({ top: 0 });
};
