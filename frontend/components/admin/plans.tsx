'use client';
import type { CSSProperties } from 'react';
import { api } from '@/lib/admin';
import { inPlan, many, words, type Plan, type Service } from '@/lib/site';
import { useAdmin } from './context';
import { Head, Words } from './parts';

function Card({ plan, colour }: { plan: Plan; colour: string }) {
  const { site, setSite, save } = useAdmin();
  const software = site.services.filter(s => s.side === 'tech' && !s.hidden);
  const n = inPlan(site, plan).length;
  const edit = (change: Partial<Plan>, box: HTMLInputElement, before: string) =>
    save(() => api('PATCH', `plans/${plan.code}`, change)).then(ok => {
      if (ok)
        setSite(now => ({
          ...now,
          plans: now.plans.map(p => (p.code === plan.code ? { ...p, ...change } : p)),
        }));
      else box.value = before;
    });
  const put = (s: Service, plans: string[]) =>
    setSite(now => ({ ...now, services: now.services.map(x => (x.slug === s.slug ? { ...x, plans } : x)) }));
  const include = (s: Service, on: boolean) => {
    const plans = on ? [...s.plans, plan.code] : s.plans.filter(c => c !== plan.code);
    put(s, plans);
    save(() => api('PATCH', `services/${s.slug}`, { plans })).then(ok => {
      if (!ok) put(s, s.plans);
    });
  };
  return (
    <article style={{ '--p': `var(--${colour})` } as CSSProperties}>
      <h2>{plan.name}</h2>
      <label>
        Name
        <input
          defaultValue={plan.name}
          maxLength={60}
          onBlur={e => {
            const v = e.target.value.trim();
            if (!v) e.target.value = plan.name;
            else if (v !== plan.name) edit({ name: v }, e.target, plan.name);
          }}
        />
      </label>
      <label>
        Price (₹)
        <input
          type="number"
          min="0"
          max="1000000000"
          step="1"
          defaultValue={plan.price ?? ''}
          onBlur={e => {
            const v = Number(e.target.value);
            if (!e.target.value || !e.target.checkValidity()) e.target.value = String(plan.price);
            else if (v !== plan.price) edit({ price: v }, e.target, String(plan.price));
          }}
        />
      </label>
      <fieldset className="list">
        <legend>
          {plan.pick ? `Buyer picks ${plan.pick} of these ${n}` : `${many(n, 'product')} included`}
        </legend>
        {software.map(s => (
          <label className="tick" key={s.slug}>
            <input
              type="checkbox"
              checked={s.plans.includes(plan.code)}
              onChange={e => include(s, e.target.checked)}
            />
            {s.name}
          </label>
        ))}
      </fieldset>
      {plan.pick && n < plan.pick ? (
        <p className="wrong" role="alert">
          Buyers cannot choose this plan until it has {plan.pick} products.
        </p>
      ) : null}
    </article>
  );
}

export function Plans() {
  const { site } = useAdmin();
  return (
    <>
      <Head
        title="Plans"
        extra={
          <a className="ghost" href="/#plans" target="_blank" rel="noopener">
            See them on the site
          </a>
        }
      >
        The ready plans, and the words on the custom option.
      </Head>
      <div className="plans">
        {site.plans.map((p, k) => (
          <Card key={p.code} plan={p} colour={['mint', 'pink', 'canary'][k % 3]} />
        ))}
        <article style={{ '--p': 'var(--blue)' } as CSSProperties}>
          <h2>{words(site, 'home.customName')}</h2>
          {['customName', 'customLine', 'customButton'].map(k => (
            <Words key={k} id={`home.${k}`} />
          ))}
          <p className="soft">
            Buyers tick any service and can suggest a price. Turn the price box off in Settings.
          </p>
        </article>
      </div>
    </>
  );
}
