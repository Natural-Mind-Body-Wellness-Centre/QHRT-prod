'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { OfferModal } from '@/components/billing/OfferModal';
import AssessmentsPage from '@/components/user/AssessmentsPage';
import { getOffer } from '@/lib/billing/catalog';

export default function LessonsPage() {
  const params = useSearchParams();
  const router = useRouter();
  const offer = getOffer(params.get('offer') ?? '') ?? null;

  return (
    <>
      <AssessmentsPage />
      <OfferModal offer={offer} mode="member" onClose={() => router.replace('/lessons')} />
    </>
  );
}
