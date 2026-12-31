import type { Metadata } from 'next';
import { Steps } from '@/components/public/lists';
import { getSite } from '@/lib/server';
import { rows, words } from '@/lib/site';

export const metadata: Metadata = { title: 'Privacy', alternates: { canonical: '/privacy' } };

export default async function Privacy() {
  const site = await getSite();
  const note = words(site, 'privacy.note');
  return (
    <main className="page">
      <section className="part split">
        <div>
          <h1>{words(site, 'privacy.headline')}</h1>
          {note && <p className="note">{note}</p>}
        </div>
        <Steps rows={rows(site, 'privacy.body')} />
      </section>
    </main>
  );
}
