'use client';
import Link from 'next/link';
import { useRef, useState, type CSSProperties } from 'react';
import { flushSync } from 'react-dom';
import { inPlan, rupees, words, type Plan, type Service } from '@/lib/site';
import { choosePlan } from '@/lib/store';
import { Get } from './job';
import { usePiles, useSite } from './site-context';

const paper = ['var(--mint)', 'var(--pink)', 'var(--canary)'];
const SHORT = 5;
const css = (o: Record<string, string | number>) => o as CSSProperties;
const price = (p: Plan) => (p.price === null ? 'Price on request' : rupees(p.price));
const Tick = () => (
  <svg className="tk" viewBox="0 0 32 30" aria-hidden="true">
    <path d="M6 16l8 9L29 3" />
  </svg>
);
/** What sets a plan apart comes first, so the short lists differ from card to card. */
const rarest = (list: Service[]) => [...list].sort((a, b) => a.plans.length - b.plans.length);

function Card({ plan: p, colour }: { plan: Plan; colour: string }) {
  const [all, setAll] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const list = rarest(inPlan(useSite(), p));
  const id = `in-${p.code}`;
  const turn = () => {
    flushSync(() => setAll(!all));
    if (all) button.current?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
  };
  return (
    <article className="plan" style={css({ '--c': colour })}>
      <i />
      <i />
      <div>
        <h3>{p.name}</h3>
        <p className="pprice">{price(p)}</p>
        <button
          type="button"
          className="btn"
          aria-label={`Choose ${p.name}`}
          onClick={() => choosePlan(p.code)}
        >
          Choose
        </button>
        <h4>{p.pick ? 'Choose from:' : 'Included:'}</h4>
        <ul id={id}>
          {(all ? list : list.slice(0, SHORT)).map((s, i) => (
            <li key={s.slug} className={i >= SHORT ? 'late' : undefined}>
              {p.pick ? <i className="box" /> : <Tick />}
              <div>
                {s.detail ? <Get service={s} named /> : s.name}
                {s.extra && <small>{s.extra}</small>}
              </div>
            </li>
          ))}
        </ul>
        {list.length > SHORT && (
          <button
            type="button"
            className="btn line"
            ref={button}
            aria-expanded={all}
            aria-controls={id}
            onClick={turn}
          >
            {all ? 'Show less' : 'Show more'}
            <span className="sr"> of {p.name}</span>
          </button>
        )}
      </div>
    </article>
  );
}

/** Every product against every plan. Folded, because it is long. */
function Compare() {
  const site = useSite();
  const { plans } = site;
  const groups = usePiles()
    .map(p => ({
      ...p,
      items: site.services.filter(
        s => !s.hidden && s.pile === p.id && plans.some(x => s.plans.includes(x.code)),
      ),
    }))
    .filter(g => g.items.length);
  return (
    <details id="compare">
      <summary>Compare plans</summary>
      <table>
        <caption className="sr">What each plan contains</caption>
        <thead>
          <tr>
            <td />
            {plans.map(p => (
              <th key={p.code} scope="col">
                {p.name}
                <small>{price(p)}</small>
              </th>
            ))}
          </tr>
        </thead>
        {groups.map(g => (
          <tbody key={g.id}>
            <tr className="grp">
              <th scope="colgroup" colSpan={plans.length + 1}>
                {g.name}
              </th>
            </tr>
            {g.items.map(s => (
              <tr key={s.slug}>
                <th scope="row">
                  {s.name}
                  {s.extra && <small>{s.extra}</small>}
                </th>
                {plans.map(p => (
                  <td key={p.code}>
                    {!s.plans.includes(p.code) ? (
                      <span className="sr">Not included</span>
                    ) : p.pick ? (
                      'Choice'
                    ) : (
                      <>
                        <Tick />
                        <span className="sr">Included</span>
                      </>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        ))}
      </table>
    </details>
  );
}

export function Plans() {
  const site = useSite();
  return (
    <section className="part wood" id="plans">
      <div className="sun" />
      <h2>{words(site, 'home.plans')}</h2>
      <div className="plans">
        {site.plans.map((p, k) => (
          <Card key={p.code} plan={p} colour={paper[k % 3]} />
        ))}
      </div>
      <div className="own">
        <h3>{words(site, 'home.customName')}</h3>
        <p>{words(site, 'home.customLine')}</p>
        <b>{site.settings.offer ? 'Your price' : 'Price on request'}</b>
        <Link className="btn" href="/custom">
          {words(site, 'home.customButton')}
        </Link>
      </div>
      {site.plans.length > 1 && <Compare />}
    </section>
  );
}
