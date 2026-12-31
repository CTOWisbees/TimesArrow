'use client';
import { useState, type FormEvent } from 'react';
import { api, why } from '@/lib/admin';
import type { Settings as Values } from '@/lib/site';
import { useAdmin } from './context';
import { Head } from './parts';

function Password() {
  const { toast } = useAdmin();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const f = new FormData(form);
    if (f.get('new') !== f.get('again')) return setError('The two new passwords are different.');
    setBusy(true);
    setError('');
    try {
      await api('POST', 'password', { old: f.get('old'), new: f.get('new') });
      form.reset();
      toast('Your password is changed.');
    } catch (x) {
      setError(why(x));
    }
    setBusy(false);
  }
  return (
    <form onSubmit={submit}>
      <h2>Your password</h2>
      <label>
        Current password
        <input name="old" type="password" required autoComplete="current-password" />
      </label>
      <label>
        New password (10 characters or more)
        <input name="new" type="password" required minLength={10} autoComplete="new-password" />
      </label>
      <label>
        New password again
        <input name="again" type="password" required minLength={10} autoComplete="new-password" />
      </label>
      {error && (
        <p className="wrong" role="alert">
          {error}
        </p>
      )}
      <button className="ghost" disabled={busy}>
        Change password
      </button>
    </form>
  );
}

export function Settings() {
  const { site, setSite, save } = useAdmin();
  const now = site.settings;
  const put = (change: Partial<Values>) =>
    save(async () => {
      const settings = await api<Values>('PATCH', 'settings', change);
      setSite(s => ({ ...s, settings }));
    });
  const tick = (key: 'planPrices' | 'itemPrices' | 'offer', label: string) => (
    <label className="tick">
      <input
        type="checkbox"
        checked={now[key]}
        onChange={e => {
          const on = e.target.checked;
          setSite(s => ({ ...s, settings: { ...s.settings, [key]: on } }));
          put({ [key]: on }).then(ok => {
            if (!ok) setSite(s => ({ ...s, settings: { ...s.settings, [key]: !on } }));
          });
        }}
      />
      {label}
    </label>
  );
  return (
    <>
      <Head title="Settings">What visitors can see and do, and who hears about it.</Head>
      <div className="set">
        <section>
          <h2>Prices</h2>
          {tick('planPrices', 'Show the prices of ready plans')}
          {tick('itemPrices', 'Show the price of each service')}
        </section>
        <section>
          <h2>Build your own</h2>
          {tick('offer', 'Let buyers suggest a price')}
          <label className="short">
            Smallest order (₹)
            <input
              type="number"
              min="0"
              max="1000000000"
              step="1"
              defaultValue={now.minCart}
              onBlur={e => {
                if (!e.target.value || !e.target.checkValidity()) e.target.value = String(now.minCart);
                else if (Number(e.target.value) !== now.minCart) put({ minCart: Number(e.target.value) });
              }}
            />
          </label>
          <p>Applied to software when service prices are shown.</p>
        </section>
        <section>
          <h2>Email alerts</h2>
          <label>
            Tell this address about new requests and messages
            <input
              type="email"
              maxLength={254}
              defaultValue={now.notify}
              placeholder="Nobody is told while this is empty"
              onBlur={e => {
                const v = e.target.value.trim();
                if (v !== now.notify) put({ notify: v });
              }}
            />
          </label>
          <p>Buyers who reply to your answers also reach this address.</p>
        </section>
        <section>
          <Password />
        </section>
      </div>
    </>
  );
}
