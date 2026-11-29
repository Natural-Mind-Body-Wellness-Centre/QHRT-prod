'use client';

import { useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { certificateHref } from '@/lib/certificateHref';

export default function LegacyCertificateRedirect() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params.slug;

  useEffect(() => {
    const controller = new AbortController();
    void fetch(`/api/user/certificates/module/${encodeURIComponent(slug)}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (response.ok && typeof body.key === 'string') {
          router.replace(certificateHref(body.key));
          return;
        }
        router.replace(`/modules/${encodeURIComponent(slug)}`);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        router.replace(`/modules/${encodeURIComponent(slug)}`);
      });
    return () => controller.abort();
  }, [router, slug]);

  return null;
}
