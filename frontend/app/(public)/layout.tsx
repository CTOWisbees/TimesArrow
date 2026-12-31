import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Footer } from '@/components/public/footer';
import { Header } from '@/components/public/header';
import { Bar } from '@/components/public/order';
import { SiteProvider } from '@/components/public/site-context';
import { ADDRESS } from '@/lib/address';
import { besley, hand, themeScript } from '@/lib/fonts';
import { getSite } from '@/lib/server';
import { words } from '@/lib/site';
import './site.css';

export async function generateMetadata(): Promise<Metadata> {
  const description = words(await getSite(), 'home.intro');
  return {
    metadataBase: new URL(ADDRESS),
    title: { default: 'TimesArrow: get the work off your desk', template: '%s: TimesArrow' },
    description,
    openGraph: { siteName: 'TimesArrow', type: 'website', locale: 'en_IN' },
    twitter: { card: 'summary_large_image' },
  };
}

export default async function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${besley.variable} ${hand.variable}`}
      data-scroll-behavior="smooth"
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <SiteProvider value={await getSite()}>
          <Header />
          {children}
          <Bar />
          <Footer />
        </SiteProvider>
      </body>
    </html>
  );
}
