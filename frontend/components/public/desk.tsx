'use client';
import Link from 'next/link';
import { useEffect, useLayoutEffect, type CSSProperties } from 'react';
import { words } from '@/lib/site';
import { go, set, useStore } from '@/lib/store';
import { Go } from './go';
import { bySide, Job } from './job';
import { Picture } from './picture';
import { usePiles, useSite } from './site-context';

const paper = ['var(--mint)', 'var(--pink)', 'var(--canary)', 'var(--blue)'];
/** Looks random, but is the same on the server and in the browser. */
const jitter = (n: number, k: number) => ((n * 7919 + k * 104729) % 997) / 997 - 0.5;
const css = (o: Record<string, string | number>) => o as CSSProperties;
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect;

export function Desk() {
  const site = useSite();
  const piles = usePiles();
  const { ids, sent, open, landed } = useStore();
  const opened = piles.find(p => p.id === open);
  const ticked = sent ? sent.ids : ids;
  const some = site.services.some(s => ticked.includes(s.slug));

  useBeforePaint(() => {
    const read = () => {
      if (location.pathname === '/') go(location.hash.slice(1), false);
    };
    if (location.hash) read();
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && document.getElementById('sheet')) go('');
    };
    addEventListener('popstate', read);
    addEventListener('keydown', escape);
    return () => {
      removeEventListener('popstate', read);
      removeEventListener('keydown', escape);
      set({ open: '', landed: true });
    };
  }, []);

  if (opened) {
    const sides = bySide(opened.items);
    const next = piles[(piles.indexOf(opened) + 1) % piles.length];
    return (
      <section className="wood" id="desk">
        <div id="sheet" style={css({ '--c': `var(--${opened.colour})` })}>
          <h1 tabIndex={-1}>{opened.name}</h1>
          <p>Tick what you want off your desk.</p>
          <div className={sides.length < 2 ? 'cols one' : 'cols'}>
            {sides.map(g => (
              <section key={g.side}>
                <h2 className="h">{words(site, g.name)}</h2>
                <ul>
                  {g.items.map(s => (
                    <Job key={s.slug} service={s} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
          <div className="foot">
            <Go to="desk" className="btn">
              Back to the desk
            </Go>
            {next !== opened && <Go to={next.id}>Next pile: {next.name}</Go>}
          </div>
        </div>
        <div className="sun" />
      </section>
    );
  }
  return (
    <section className="wood" id="desk">
      <div id="look">
        <h1>{words(site, 'home.headline')}</h1>
        <p>{words(site, 'home.intro')}</p>
        <div className="ways">
          <Link className="btn" href="/custom">
            {words(site, 'home.build')}
          </Link>
          <Go className="more" to="plans">
            {words(site, 'home.ready')}
          </Go>
        </div>
        <div id="scene" className={some || sent ? 'eased' : undefined}>
          <div id="men">
            <Picture site={site} id="worried" className="worried" />
            <Picture site={site} id="calm" className="calm" />
          </div>
          <svg className="edge" viewBox="0 0 1000 10" preserveAspectRatio="none" aria-hidden="true">
            <path d="M-5 6C120 3 260 7 420 5S760 3 1005 6" />
          </svg>
          <ul id="piles" className={landed ? undefined : 'first'}>
            {piles.map((p, k) => {
              const off = p.items.filter(s => ticked.includes(s.slug)).length;
              const left = p.items.length - off;
              const sheets = Math.min(p.items.length, 10);
              const standing = Math.ceil((left * sheets) / p.items.length);
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    className="pile"
                    data-open={p.id}
                    onClick={() => go(p.id)}
                    style={css({ '--c': `var(--${p.colour})`, '--r': `${p.tilt}deg`, '--n': standing })}
                  >
                    {Array.from({ length: sheets }, (_, i) => (
                      <i
                        key={i}
                        className={i >= standing ? 'off' : undefined}
                        style={css({
                          '--i': i,
                          '--t': `${(jitter(i + 3, k + 1) * 9).toFixed(1)}deg`,
                          '--p': paper[(i * 3 + k) % 4],
                          '--x': `${(jitter(i + k * 9, 2) * 70).toFixed(0)}vw`,
                          '--y': `${(jitter(i + k * 9, 5) * 60 - 30).toFixed(0)}vh`,
                          '--z': `${(jitter(i, 7) * 150).toFixed(0)}deg`,
                        })}
                      />
                    ))}
                    <span
                      className="face"
                      style={css({
                        '--x': `${(jitter(k, 3) * 40).toFixed(0)}vw`,
                        '--y': '-30vh',
                        '--z': `${k % 2 ? 30 : -30}deg`,
                      })}
                    >
                      <b>{p.name}</b>
                      <em>{!off ? p.ask : left ? `${off} gone, ${left} to go` : 'All gone!'}</em>
                      <u>Open</u>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <div className="sun" />
    </section>
  );
}
