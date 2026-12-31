'use client';
import { useState, type CSSProperties, type FormEvent } from 'react';
import { api, fullDate, shortDate, why, type Request } from '@/lib/admin';
import { colourOf, many, rupees } from '@/lib/site';
import { Answer, type Draft } from './answer';
import { useAdmin } from './context';
import { Inbox } from './inbox';

const css = (o: Record<string, string>) => o as CSSProperties;
const LABEL: Record<string, string> = { Priced: 'Price sent' };
const label = (r: Request) => LABEL[r.status] ?? r.status;
const papers = (r: Request) =>
  r.items.length
    ? r.items.slice(0, 10).map(i => colourOf(i.pile))
    : ['mint', 'pink', 'canary', 'blue', 'mint', 'pink'].map(c => `var(--${c})`);

function Open({ r, change }: { r: Request; change: (next: Partial<Request>) => void }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const { toast } = useAdmin();
  const reopen = () =>
    api<Request>('POST', `requests/${r.id}/answer`, { status: 'New' }).then(
      n => {
        change(n);
        toast('Reopened. No email was sent.');
      },
      e => toast(`Not saved. ${why(e)}`),
    );
  const price = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setDraft({ status: 'Priced', price: Number(new FormData(e.currentTarget).get('price')) });
  };
  return (
    <>
      {r.status !== 'New' && <div className="mark">{label(r)}</div>}
      <h2>{r.company}</h2>
      <p>
        {r.name}, <a href={`mailto:${r.email}`}>{r.email}</a>
      </p>
      <p className="date">{fullDate(r.at)}</p>
      <ul className="sheets">
        {r.plan && <li style={css({ '--p': 'var(--canary)', '--t': '0deg' })}>{r.plan} plan</li>}
        {r.items.map((i, k) => (
          <li
            key={i.slug}
            style={css({ '--p': colourOf(i.pile), '--t': `${(((k * 37) % 5) - 2) * 0.3}deg` })}
          >
            {i.name}
          </li>
        ))}
      </ul>
      <div className="sum">
        {r.plan ? (
          <div>
            <b>{rupees(r.list)}</b>
            <span>Plan price</span>
          </div>
        ) : (
          <>
            <div>
              <b>{r.offer ? rupees(r.offer) : 'None'}</b>
              <span>Price they suggest</span>
            </div>
            {r.list > 0 && (
              <div>
                <b>{rupees(r.list)}</b>
                <span>Our list price for the software</span>
              </div>
            )}
            {r.offer && r.list > 0 && (
              <div>
                <b>{Math.round((r.offer / r.list) * 100)}%</b>
                <span>of our list price</span>
              </div>
            )}
          </>
        )}
        {r.quoted && (
          <div>
            <b>{rupees(r.quoted)}</b>
            <span>Price we sent</span>
          </div>
        )}
      </div>
      {r.extras.map(x => (
        <p className="below" key={x}>
          {x}
        </p>
      ))}
      {r.below && <p className="below">Below the smallest order set in Settings.</p>}
      <div className="act">
        {r.status !== 'New' ? (
          <button type="button" className="ghost" onClick={reopen}>
            Reopen
          </button>
        ) : (
          <>
            {r.plan && (
              <button type="button" className="btn" onClick={() => setDraft({ status: 'Confirmed' })}>
                Confirm order
              </button>
            )}
            {!r.plan && r.offer && (
              <button type="button" className="btn" onClick={() => setDraft({ status: 'Accepted' })}>
                Accept their price
              </button>
            )}
            <button type="button" className="ghost" onClick={() => setDraft({ status: 'Declined' })}>
              Decline
            </button>
            {!r.plan && (
              <form onSubmit={price}>
                <label>
                  Our price (₹)
                  <input
                    type="number"
                    name="price"
                    min="1"
                    max="1000000000"
                    step="1"
                    required
                    inputMode="numeric"
                  />
                </label>
                <button className={r.offer ? 'ghost' : 'btn'}>Send price</button>
              </form>
            )}
          </>
        )}
      </div>
      {draft && (
        <Answer
          request={r}
          draft={draft}
          onClose={() => setDraft(null)}
          onSent={n => {
            setDraft(null);
            change(n);
            toast('Sent. The buyer has your answer.');
          }}
        />
      )}
    </>
  );
}

export const Requests = () => (
  <Inbox<Request>
    kind="requests"
    title="Requests"
    done="Everything is answered."
    none="No requests yet. They show up here when a visitor sends the form."
    row={r => (
      <>
        <span className="mini">
          {papers(r).map((p, i) => (
            <i key={i} style={css({ '--p': p })} />
          ))}
        </span>
        <b>{r.company}</b>
        <span className={`st ${r.status}`}>{label(r)}</span>
        <span>
          {r.plan ? `${r.plan} plan` : many(r.items.length, 'service')}, {shortDate(r.at)}
        </span>
        <span className="money">{r.offer ? rupees(r.offer) : r.plan ? rupees(r.list) : 'No price'}</span>
      </>
    )}
    open={(r, change) => <Open r={r} change={change} />}
  />
);
