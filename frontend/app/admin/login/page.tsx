'use client';
import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { api, why } from '@/lib/admin';

export default function Login() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<{ email: string }>('GET', 'me').then(
      who => {
        if (who.email) location.replace('/admin/requests');
      },
      () => {},
    );
  }, []);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError('');
    try {
      await api('GET', 'me'); // makes sure the form's safety cookie is there
      await api('POST', 'login', { email: f.get('email'), password: f.get('password') });
      location.replace('/admin/requests');
    } catch (x) {
      setError(why(x));
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <title>Sign in: TimesArrow admin</title>
      <div className="stack" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </div>
      <form method="post" onSubmit={submit}>
        <h1>TimesArrow admin</h1>
        <label>
          Email
          <input name="email" type="email" required autoComplete="username" />
        </label>
        <label>
          Password
          <input name="password" type="password" required autoComplete="current-password" />
        </label>
        {error && (
          <p className="wrong" role="alert">
            {error}
          </p>
        )}
        <button className="btn" disabled={busy}>
          {busy ? 'Signing in' : 'Sign in'}
        </button>
        <Link className="plain" href="/">
          Back to the public site
        </Link>
      </form>
    </main>
  );
}
