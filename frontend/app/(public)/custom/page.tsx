import type { Metadata } from 'next';
import Link from 'next/link';
import { Builder } from '@/components/public/builder';
import { Order } from '@/components/public/order';
import { getSite } from '@/lib/server';
import { SECTIONS, words } from '@/lib/site';

type Props = { searchParams: Promise<{ show?: string | string[] }> };
const section = async (search: Props['searchParams']) => {
  const { show } = await search;
  return SECTIONS.find(s => s.side === show);
};

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const site = await getSite();
  const only = await section(searchParams);
  return only
    ? {
        title: words(site, only.name),
        description: words(site, only.about),
        alternates: { canonical: `/custom?show=${only.side}` },
      }
    : {
        title: 'Build your own',
        description: words(site, 'custom.intro'),
        alternates: { canonical: '/custom' },
      };
}

export default async function Custom({ searchParams }: Props) {
  const site = await getSite();
  const only = await section(searchParams);
  const show = [
    { name: 'Everything', side: '' },
    ...SECTIONS.map(s => ({ name: words(site, s.name), side: s.side as string })),
  ];
  return (
    <main className="page">
      <section className="part wood" id="build">
        <div className="intro">
          <h1>{words(site, only?.name ?? 'custom.headline')}</h1>
          <p className="lead">{words(site, only?.about ?? 'custom.intro')}</p>
        </div>
        <nav className="show" aria-label="Show">
          {show.map(s => (
            <Link
              key={s.side}
              href={s.side ? `/custom?show=${s.side}` : '/custom'}
              scroll={false}
              aria-current={s.side === (only?.side ?? '') ? 'page' : undefined}
            >
              {s.name}
            </Link>
          ))}
        </nav>
        <Builder key={only?.side} side={only?.side ?? ''} />
        <div className="sun" />
      </section>
      <Order />
    </main>
  );
}
