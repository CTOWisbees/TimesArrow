import type { Metadata } from 'next';
import { Plans } from '@/components/admin/plans';

export const metadata: Metadata = { title: 'Plans' };

export default function Page() {
  return <Plans />;
}
