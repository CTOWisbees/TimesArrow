import { Suspense, type ReactNode } from 'react';
import { AdminProvider } from '@/components/admin/context';
import { Side } from '@/components/admin/side';

export default function SignedIn({ children }: { children: ReactNode }) {
  return (
    <AdminProvider>
      <div className="app">
        <Side />
        <main id="main" tabIndex={-1}>
          <Suspense>{children}</Suspense>
        </main>
      </div>
    </AdminProvider>
  );
}
