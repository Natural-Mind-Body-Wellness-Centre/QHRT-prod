import type { Metadata } from 'next';
import CertificatePage from '@/components/user/CertificatePage';

export const metadata: Metadata = {
  title: 'Certificate',
};

export default async function Page({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  return <CertificatePage certificateKey={key} />;
}
