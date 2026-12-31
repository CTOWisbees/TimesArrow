'use client';
import { useRef, type CSSProperties } from 'react';
import { colourOf, many, reads, words } from '@/lib/site';
import { toForm, toggle, useStore } from '@/lib/store';
import { bySide, Job } from './job';
import { usePiles, useSite } from './site-context';

const css = (o: Record<string, string | number>) => o as CSSProperties;

/** One group open at a time. Every tick lands on the stack as a sheet in its group's colour. */
export function Builder({ side }: { side: string }) {
  const site = useSite();
  const { ids, sent } = useStore();
  const title = useRef<HTMLHeadingElement>(null);
  const list = (sent ? sent.ids : ids).flatMap(id => site.services.find(s => s.slug === id) ?? []);
  const piles = usePiles()
    .map(p => ({ ...p, items: p.items.filter(s => !side || s.side === side) }))
    .filter(p => p.items.length);
  return (
    <div className="bench">
      <div id="groups">
        {piles.map((p, i) => {
          const picked = p.items.filter(s => list.includes(s)).length;
          return (
            <details key={p.id} name="group" open={i === 0} style={css({ '--c': `var(--${p.colour})` })}>
              <summary>
                <span>{p.name}</span>
                <em>{picked ? `${picked} picked` : ''}</em>
              </summary>
              {bySide(p.items).map(g => (
                <div key={g.side}>
                  <h2>{words(site, g.name)}</h2>
                  <ul>
                    {g.items.map(s => (
                      <Job key={s.slug} service={s} />
                    ))}
                  </ul>
                </div>
              ))}
            </details>
          );
        })}
      </div>
      <aside aria-labelledby="stk">
        <div id="tray" style={css({ '--n': list.length || 1 })}>
          {!list.length && <p id="none">{words(site, 'custom.empty')}</p>}
          <ul id="mystack">
            {list.map((s, i) => (
              <li
                key={s.slug}
                className="new"
                style={css({
                  '--i': i,
                  '--p': colourOf(s.pile),
                  '--t': `${((((i * 37) % 7) - 3) * 0.35).toFixed(2)}deg`,
                })}
              >
                {sent ? (
                  <b>{reads(s)}</b>
                ) : (
                  <button
                    type="button"
                    aria-label={`Take off: ${reads(s)}`}
                    onClick={() => {
                      toggle(s.slug);
                      title.current?.focus({ preventScroll: true });
                    }}
                  >
                    <b>{reads(s)}</b>
                    <i aria-hidden="true">Take off</i>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
        <h2 id="stk" tabIndex={-1} ref={title}>
          Your stack
        </h2>
        <p id="tot" role="status">
          {sent ? 'Sent' : list.length ? many(list.length, 'service') : ''}
        </p>
        {list.length > 0 && !sent && (
          <a
            className="btn"
            id="go"
            href="#yours"
            onClick={e => {
              e.preventDefault();
              toForm();
            }}
          >
            Get a quote
          </a>
        )}
      </aside>
    </div>
  );
}
