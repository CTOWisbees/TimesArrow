'use client';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { send } from '@/lib/send';
import { Trap } from './order';

export function Ask() {
  const [state, setState] = useState<'' | 'busy' | 'done'>('');
  const [error, setError] = useState('');
  const done = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state === 'done') done.current?.focus();
  }, [state]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (state) return;
    const data = Object.fromEntries(new FormData(e.currentTarget));
    setState('busy');
    setError('');
    const wrong = await send('/api/messages', data);
    setError(wrong);
    setState(wrong ? '' : 'done');
  }
  if (state === 'done')
    return (
      <div className="bk">
        <div className="sent" tabIndex={-1} ref={done}>
          <h2>Got it.</h2>
          <p>We will reply by email.</p>
        </div>
        <button type="button" className="link" onClick={() => setState('')}>
          Ask something else
        </button>
      </div>
    );
  return (
    <form className="bk" onSubmit={submit}>
      <label>
        Your name
        <input name="name" required maxLength={120} autoComplete="name" />
      </label>
      <label>
        Company (optional)
        <input name="company" maxLength={160} autoComplete="organization" />
      </label>
      <label>
        Work email
        <input name="email" type="email" required maxLength={254} autoComplete="email" />
      </label>
      <label>
        Your question
        <textarea name="text" rows={5} required maxLength={5000} />
      </label>
      <Trap />
      {error && (
        <p className="wrong" role="alert">
          {error}
        </p>
      )}
      <button className="send" disabled={state === 'busy'}>
        {state === 'busy' ? 'Sending' : 'Send'}
      </button>
    </form>
  );
}
