import type { Metadata } from 'next';
import { Pictures } from '@/components/admin/pictures';

export const metadata: Metadata = { title: 'Pictures' };

export default function Page() {
  return <Pictures />;
}
