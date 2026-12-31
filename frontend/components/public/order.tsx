'use client';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { inPlan, many, rupees, type Service } from '@/lib/site';
import { send } from '@/lib/send';
import { pick, set, toForm, toggle, useStore } from '@/lib/store';
import { Get } from './job';
import { Picture } from './picture';
import { useSite } from './site-context';

/** A box people never see. Robots fill it in, and the server drops what they send. */
export const Trap = () => (
  <div className="sr" aria-hidden="true">
    <label>
      Leave this empty
      <input name="website" tabIndex={-1} autoComplete="off" />
    </label>
  </div>
);

/** What replaces the form once a request has gone. */
function Sent({ line }: { line: string }) {
  const again = () => {
    set({ sent: null });
    // the home page has the desk, the custom page has the builder
    const start = document.getElementById('desk') ?? document.getElementById('build');
    start?.scrollIntoView();
  };
  return (
    <div className="bk">
      <div className="sent" role="status">
        <h3>Sent.</h3>
        <p>{line}</p>
        <p>We will review it and reply by email.</p>
      </div>
      <button type="button" className="link" onClick={again}>
        Start another
      </button>
    </div>
  );
}

/** For a plan where the buyer picks a set number of products, such as Basic. */
function Picks({ choices, chosen, most }: { choices: Service[]; chosen: string[]; most: number }) {
  const full = chosen.length >= most;
  return (
    <fieldset>
      <legend>
        Choose exactly {most} ({chosen.length} chosen)
      </legend>
      {choices.map(s => {
        const on = chosen.includes(s.slug);
        return (
          <div key={s.slug}>
            <label className="tick">
              <input type="checkbox" checked={on} disabled={!on && full} onChange={() => pick(s.slug)} />{' '}
              {s.name}
            </label>
            <Get service={s} />
          </div>
        );
      })}
    </fieldset>
  );
}

/** The buyer's own list, with a way to take each service off it. */
function Stack({ items }: { items: Service[] }) {
  const remove = (slug: string) => {
    toggle(slug);
    // the button that had the focus is gone now, so move it to the heading
    document.getElementById('ttl')?.focus({ preventScroll: true });
  };
  return (
    <ul>
      {items.map(s => (
        <li key={s.slug}>
          <span>
            {s.name}
            {s.side === 'managed' && ' (scoped with you)'}
          </span>
          <button type="button" aria-label={`Remove ${s.name}`} onClick={() => remove(s.slug)}>
            Remove
          </button>
        </li>
      ))}
    </ul>
  );
}

/** The order form. It stays out of sight until there is something to send. */
export function Order() {
  const site = useSite();
  const { settings } = site;
  const router = useRouter();
  const { ids, plan: code, picks, sent, nudge } = useStore();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const section = useRef<HTMLElement>(null);
  const items = ids.flatMap(id => site.services.find(s => s.slug === id) ?? []);
  const plan = site.plans.find(p => p.code === code);
  const software = items.filter(s => s.side === 'tech');
  const total = items.reduce((t, s) => t + (s.price ?? 0), 0);
  const choices = plan?.pick ? inPlan(site, plan) : [];
  const chosen = picks.filter(id => choices.some(s => s.slug === id));
  const extras = (
    plan?.pick ? choices.filter(s => chosen.includes(s.slug)) : plan ? inPlan(site, plan) : items
  ).filter(s => s.extra);
  const missing = !plan && settings.itemPrices && software.length > 0 ? settings.minCart - total : 0;
  const canOffer = !plan && settings.offer && software.length > 0;
  const shown = !!(items.length || plan || sent);

  useEffect(() => {
    const see = new IntersectionObserver(([e]) => set({ formSeen: e.isIntersecting }), {
      rootMargin: '0px 0px -25% 0px',
    });
    if (section.current) see.observe(section.current);
    return () => {
      see.disconnect();
      set({ formSeen: false });
    };
  }, []);
  const seen = useRef(nudge);
  useEffect(() => {
    if (nudge !== seen.current) {
      seen.current = nudge;
      toForm();
    }
  }, [nudge]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const offer = canOffer && f.offer ? Number(f.offer) : null;
    const list = plan ? chosen : items.map(s => s.slug);
    setBusy(true);
    setError('');
    const wrong = await send('/api/requests', {
      name: f.name,
      company: f.company,
      email: f.email,
      website: f.website,
      plan: plan?.code ?? '',
      items: list,
      offer,
    });
    setBusy(false);
    if (wrong) {
      setError(wrong);
      router.refresh();
      return;
    }
    set({
      sent: {
        ids: plan ? [] : list,
        line: plan
          ? `Your request for ${plan.name}.`
          : offer
            ? `Your price of ${rupees(offer)} for ${many(list.length, 'service')}.`
            : `Your request for ${many(list.length, 'service')}.`,
      },
      nudge: nudge + 1,
      plan: '',
      picks: [],
      ...(plan ? {} : { ids: [] }),
    });
  }

  const n = sent ? sent.ids.length : items.length;
  return (
    <section className="part wood" id="yours" hidden={!shown} ref={section}>
      <div>
        <h2 id="ttl" tabIndex={-1}>
          {sent
            ? 'It is with us now.'
            : plan
              ? 'One stack, handed over.'
              : `${many(n, 'thing')} off your desk.`}
        </h2>
        <p>{sent ? 'Put the kettle on.' : 'Tell us who you are and we will reply by email.'}</p>
        <Picture site={site} id="calm" className="after" silent lazy />
      </div>
      <div id="bucket">
        {sent ? (
          <Sent line={sent.line} />
        ) : (
          <form className="bk" onSubmit={submit}>
            {plan ? (
              <>
                <h3>{plan.name}</h3>
                <p className="total">{plan.price === null ? 'Price on request' : rupees(plan.price)}</p>
              </>
            ) : (
              <h3>Your stack</h3>
            )}
            {plan?.pick ? <Picks choices={choices} chosen={chosen} most={plan.pick} /> : null}
            {!plan && <Stack items={items} />}
            {!plan && settings.itemPrices && software.length > 0 && (
              <p className="total">
                <span>List price</span>
                <span>{rupees(total)}</span>
              </p>
            )}
            {extras.map(s => (
              <p className="extra" key={s.slug}>
                {s.name}: {s.extra}
              </p>
            ))}
            {missing > 0 && (
              <p role="status">
                Smallest order is {rupees(settings.minCart)}. Add {rupees(missing)} more.
              </p>
            )}
            {canOffer && (
              <label>
                Your price for the software (₹, optional)
                <input name="offer" type="number" min="1" max="1000000000" step="1" inputMode="numeric" />
              </label>
            )}
            <label>
              Your name
              <input name="name" required maxLength={120} autoComplete="name" />
            </label>
            <label>
              Company
              <input name="company" required maxLength={160} autoComplete="organization" />
            </label>
            <label>
              Work email
              <input name="email" type="email" required maxLength={254} autoComplete="email" />
            </label>
            <Trap />
            {error && (
              <p className="wrong" role="alert">
                {error}
              </p>
            )}
            <button
              className="send"
              disabled={busy || missing > 0 || (!!plan?.pick && chosen.length !== plan.pick)}
            >
              {busy ? 'Sending' : plan ? 'Send request' : 'Request a quote'}
            </button>
            {plan && (
              <button
                type="button"
                className="link"
                onClick={() => {
                  set({ plan: '' });
                  if (!items.length) document.getElementById('plans')?.scrollIntoView();
                }}
              >
                {items.length ? 'Back to my stack' : 'Never mind'}
              </button>
            )}
          </form>
        )}
      </div>
    </section>
  );
}

/** Keeps count along the bottom of the screen, until the form itself is in view. */
export function Bar() {
  const site = useSite();
  const { ids, formSeen, sent } = useStore();
  const path = usePathname();
  const n = site.services.filter(s => ids.includes(s.slug)).length;
  if (path !== '/' && path !== '/custom') return null;
  return (
    <div
      id="gone"
      className={!n || formSeen || sent ? 'away' : undefined}
      role="region"
      aria-label="Handed over so far"
    >
      <span role="status">{many(n, 'thing')} off your desk</span>
      <a
        className="btn"
        href="#yours"
        onClick={e => {
          e.preventDefault();
          toForm();
        }}
      >
        Get a quote
      </a>
    </div>
  );
}
