import type { Metadata } from 'next';
import { Steps } from '@/components/public/lists';
import { getSite } from '@/lib/server';
import { rows, words } from '@/lib/site';

export const metadata: Metadata = { title: 'Terms', alternates: { canonical: '/terms' } };

export default async function Terms() {
  const site = await getSite();
  const note = words(site, 'terms.note');
  return (
    <main className="page">
      <section className="part split">
        <div>
          <h1>{words(site, 'terms.headline')}</h1>
          {note && <p className="note">{note}</p>}
        </div>
        <Steps rows={rows(site, 'terms.body')} />
      </section>
    </main>
  );
}
