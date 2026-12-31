'use client';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { api, why, type List, type Person } from '@/lib/admin';
import { useAdmin } from './context';
import { Head, Q } from './parts';

const SHOW = [
  ['', 'All'],
  ['waiting', 'Waiting'],
  ['answered', 'Answered'],
] as const;

type Props<T> = {
  kind: 'requests' | 'messages';
  title: string;
  none: string;
  done: string;
  row: (item: T) => ReactNode;
  open: (item: T, change: (next: Partial<T>) => void) => ReactNode;
};
/** The list on the left and the opened one on the right. Requests and messages both use it. */
export function Inbox<T extends Person>({ kind, title, none, done, row, open }: Props<T>) {
  const params = useSearchParams();
  const show = params.get('show') ?? '';
  const id = Number(params.get('id')) || 0;
  const { counts, recount } = useAdmin();
  const [list, setList] = useState<(List<T> & { show: string }) | null>(null);
  const [old, setOld] = useState<T | null>(null);
  const [missing, setMissing] = useState(0);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [again, setAgain] = useState(0);

  useEffect(() => {
    let live = true;
    api<List<T>>('GET', `${kind}?show=${show}`).then(
      l => {
        if (live) {
          setList({ ...l, show });
          setError('');
          recount();
        }
      },
      e => {
        if (live) setError(why(e));
      },
    );
    return () => {
      live = false;
    };
  }, [kind, show, again, recount]);

  const ready = list && list.show === show;
  const found = ready ? list.rows.find(r => r.id === id) : undefined;
  // an address that points at an older one, not on the first page
  const far = ready && id > 0 && !found && old?.id !== id && missing !== id;
  useEffect(() => {
    if (!far) return;
    let live = true;
    api<List<T>>('GET', `${kind}?before=${id + 1}`).then(
      l => {
        if (!live) return;
        if (l.rows[0]?.id === id) setOld(l.rows[0]);
        else setMissing(id);
      },
      () => {
        if (live) setMissing(id);
      },
    );
    return () => {
      live = false;
    };
  }, [far, id, kind]);

  if (error)
    return (
      <>
        <Head title={title}>These could not be loaded.</Head>
        <p className="empty" role="alert">
          {error}
        </p>
        <button type="button" className="btn" onClick={() => setAgain(again + 1)}>
          Try again
        </button>
      </>
    );
  const picked = found ?? (id ? (old?.id === id ? old : undefined) : ready ? list.rows[0] : undefined);
  const waiting = counts[kind];
  const change = (next: Partial<T>) => {
    setList(l => l && { ...l, rows: l.rows.map(r => (r.id === picked?.id ? { ...r, ...next } : r)) });
    setOld(o => (o && o.id === picked?.id ? { ...o, ...next } : o));
    recount();
  };
  async function more() {
    if (!list) return;
    setBusy(true);
    try {
      const l = await api<List<T>>('GET', `${kind}?show=${show}&before=${list.rows.at(-1)!.id}`);
      setList({ ...list, more: l.more, rows: [...list.rows, ...l.rows] });
    } catch (e) {
      setError(why(e));
    }
    setBusy(false);
  }
  return (
    <>
      <Head title={title}>{waiting ? `${waiting} waiting for an answer.` : done}</Head>
      <nav className="tabs" aria-label="Show">
        {SHOW.map(([key, name]) => (
          <Q key={key} set={{ show: key, id: '' }} aria-current={show === key ? 'page' : undefined}>
            {name}
          </Q>
        ))}
      </nav>
      {!ready ? (
        <p className="empty">Loading</p>
      ) : !list.rows.length ? (
        <p className="empty">{show ? 'Nothing here.' : none}</p>
      ) : (
        <div className="desk">
          <div>
            <ul className="reqs">
              {list.rows.map(r => (
                <li key={r.id}>
                  <Q
                    set={{ id: String(r.id) }}
                    className="req"
                    aria-current={r.id === picked?.id ? 'true' : undefined}
                    onGo={() => {
                      if (innerWidth <= 860)
                        requestAnimationFrame(() => document.querySelector('.open')?.scrollIntoView());
                    }}
                  >
                    {row(r)}
                  </Q>
                </li>
              ))}
            </ul>
            {list.more && (
              <button type="button" className="ghost older" disabled={busy} onClick={more}>
                {busy ? 'Loading' : 'Show older'}
              </button>
            )}
          </div>
          {picked ? (
            <section className="open" key={picked.id} aria-label="Opened">
              {open(picked, change)}
            </section>
          ) : (
            <p className="empty">{missing === id ? 'That one is no longer here.' : 'Loading'}</p>
          )}
        </div>
      )}
    </>
  );
}
