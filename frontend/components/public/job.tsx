'use client';
import { reads, rupees, SECTIONS, type Service } from '@/lib/site';
import { toggle, useStore } from '@/lib/store';

export const bySide = (items: Service[]) =>
  SECTIONS.map(s => ({ ...s, items: items.filter(i => i.side === s.side) })).filter(g => g.items.length);

/** The details stay folded, so a list still reads as a list. */
export const Get = ({ service: s, named }: { service: Service; named?: boolean }) =>
  s.detail ? (
    <details className="get">
      <summary>
        {named ? (
          s.name
        ) : (
          <>
            What you get<span className="sr"> with {s.name}</span>
          </>
        )}
      </summary>
      <p>{s.detail}</p>
    </details>
  ) : null;

/** One service on a checklist. */
export function Job({ service: s }: { service: Service }) {
  const on = useStore().ids.includes(s.slug);
  return (
    <li>
      <button type="button" className="job" aria-pressed={on} onClick={() => toggle(s.slug)}>
        <svg viewBox="0 0 32 30" aria-hidden="true">
          <path d="M6 16l8 9L29 3" />
        </svg>
        <b>{reads(s)}</b>
        {s.plain && <small>{s.name}</small>}
        {s.price ? <small className="price">{rupees(s.price)}</small> : null}
        {s.extra && <small className="extra">{s.extra}</small>}
      </button>
      <Get service={s} />
    </li>
  );
}
