import type { NextRequest } from 'next/server';

/** Public site origin for Auth redirect URLs. */
export function appOrigin(request: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_APP_ORIGIN?.trim();
  if (configured) return configured.replace(/\/$/, '');
  return request.nextUrl.origin;
}
