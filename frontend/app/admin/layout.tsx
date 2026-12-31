import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { besley, themeScript } from '@/lib/fonts';
import './admin.css';

export const metadata: Metadata = {
  title: { default: 'TimesArrow admin', template: '%s: TimesArrow admin' },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={besley.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
