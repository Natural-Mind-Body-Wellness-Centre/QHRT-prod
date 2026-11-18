import type { Metadata } from 'next';
import { Suspense } from 'react';
import MemberPackages from '@/components/billing/MemberPackages';

export const metadata: Metadata = {
  title: 'Access',
};

export default function PackagesPage() {
  return (
    <Suspense fallback={null}>
      <MemberPackages />
    </Suspense>
  );
}
