'use client';
import { useEffect, useState, type FormEvent } from 'react';
import { api, why, type Request } from '@/lib/admin';
import { Drawer } from './parts';

export type Draft = { status: string; price?: number };
const TITLE: Record<string, string> = {
  Accepted: 'Accept their price',
  Confirmed: 'Confirm the order',
  Declined: 'Decline',
  Priced: 'Send our price',
};

/** Shows the exact email first. Nothing reaches the buyer until Send is pressed here. */
export function Answer({
  request,
  draft,
  onClose,
  onSent,
}: {
  request: Request;
  draft: Draft;
  onClose: () => void;
  onSent: (r: Request) => void;
}) {
  const [note, setNote] = useState('');
  const [mail, setMail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let live = true;
    const wait = setTimeout(
      () =>
        api<{ body: string }>('POST', `requests/${request.id}/preview`, { ...draft, note }).then(
          p => {
            if (live) {
              setMail(p.body);
              setError('');
            }
          },
          e => {
            if (live) setError(why(e));
          },
        ),
      note ? 350 : 0,
    );
    return () => {
      live = false;
      clearTimeout(wait);
    };
  }, [request.id, draft, note]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      onSent(await api<Request>('POST', `requests/${request.id}/answer`, { ...draft, note }));
    } catch (x) {
      setError(why(x));
      setBusy(false);
    }
  }
  return (
    <Drawer label={TITLE[draft.status]} onClose={onClose}>
      <form onSubmit={submit}>
        <h2>{TITLE[draft.status]}</h2>
        <p>
          This email goes to <b>{request.email}</b>.
        </p>
        <div className="mail" aria-live="polite">
          {mail || 'Loading'}
        </div>
        <label>
          Add a note (optional)
          <textarea value={note} maxLength={2000} rows={4} onChange={e => setNote(e.target.value)} />
        </label>
        {error && (
          <p className="wrong" role="alert">
            {error}
          </p>
        )}
        <div className="row">
          <button className="btn" disabled={busy || !mail}>
            {busy ? 'Sending' : 'Send email'}
          </button>
          <button type="button" className="ghost" onClick={onClose}>
            Cancel
          </button>
        </div>
      </form>
    </Drawer>
  );
}
