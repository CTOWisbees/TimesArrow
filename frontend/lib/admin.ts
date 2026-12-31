'use client';
const cookie = (name: string) =>
  document.cookie
    .split('; ')
    .find(c => c.startsWith(name + '='))
    ?.slice(name.length + 1) ?? '';

export class Failed extends Error {}

/** Talks to the admin API. A lost sign-in goes to the sign-in page; anything else throws a sentence to show. */
export async function api<T = { ok: boolean }>(
  method: string,
  url: string,
  data?: unknown,
  keepalive = false,
): Promise<T> {
  const file = data instanceof FormData;
  let answer: Response;
  try {
    answer = await fetch(`/api/admin/${url}`, {
      method,
      keepalive,
      body: data === undefined ? undefined : file ? data : JSON.stringify(data),
      headers: {
        'X-CSRFToken': cookie('timesarrow_csrf'),
        ...(file || data === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
    });
  } catch {
    throw new Failed('The server could not be reached.');
  }
  const body = await answer.json().catch(() => null);
  if (answer.status === 401 && url !== 'login') {
    location.assign('/admin/login');
    return new Promise(() => {});
  }
  if (!answer.ok || !body) throw new Failed(body?.error || 'That did not work. Please try again.');
  return body;
}
export const why = (e: unknown) => (e instanceof Failed ? e.message : 'That did not work. Please try again.');

export type Item = {
  slug: string;
  name: string;
  plain: string;
  side: string;
  pile: string;
  price: number | null;
};
export type Person = { id: number; at: string; name: string; company: string; email: string; status: string };
export type Request = Person & {
  plan: string;
  items: Item[];
  list: number;
  offer: number | null;
  quoted: number | null;
  extras: string[];
  below: boolean;
};
export type Message = Person & { text: string };
export type List<T> = { rows: T[]; more: boolean; waiting: number };

const day = (o: Intl.DateTimeFormatOptions) => (iso: string) =>
  new Date(iso).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', ...o });
export const shortDate = day({ day: 'numeric', month: 'short' });
export const fullDate = day({
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
