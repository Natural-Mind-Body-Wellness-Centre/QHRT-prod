import type { Metadata } from 'next';
import { Suspense } from 'react';
import DemoConfirm from '@/components/billing/DemoConfirm';

export const metadata: Metadata = {
  title: 'Demo checkout',
};

export default function DemoConfirmPage() {
  return (
    <Suspense fallback={null}>
      <DemoConfirm />
    </Suspense>
  );
}
