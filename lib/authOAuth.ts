import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export const OAUTH_FROM_COOKIE = 'qhrt_oauth_from';

export type OAuthFrom = 'login' | 'signup';
export type OAuthFailReason = 'cancelled' | 'unavailable' | 'exists' | 'error' | 'limited';

type CookieToSet = {
  name: string;
  value: string;
  options?: object;
};

export function parseOAuthFrom(raw: string | null | undefined): OAuthFrom {
  return raw === 'signup' ? 'signup' : 'login';
}

export function oauthFailUrl(request: NextRequest, from: OAuthFrom, reason: OAuthFailReason): URL {
  return new URL(`/${from}?oauth=${reason}`, request.nextUrl.origin);
}

export function oauthFromCookieOptions(secure: boolean) {
  return {
    httpOnly: true as const,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 10 * 60,
    secure,
  };
}

export function copyCookies(response: NextResponse, cookies: CookieToSet[]) {
  for (const cookie of cookies) {
    response.cookies.set(cookie.name, cookie.value, cookie.options);
  }
}

/** True when GoTrue will send the browser to Google. Does not use the PKCE URL. */
export async function googleProviderEnabled(authorizeUrl: string): Promise<boolean | 'unknown'> {
  try {
    const probeUrl = new URL(authorizeUrl);
    probeUrl.search = 'provider=google';
    const res = await fetch(probeUrl, { method: 'GET', redirect: 'manual' });
    if (res.status >= 300 && res.status < 400) return true;
    const body = (await res.json().catch(() => null)) as { msg?: string; message?: string } | null;
    const message = (body?.msg ?? body?.message ?? '').toLowerCase();
    if (message.includes('provider is not enabled') || message.includes('unsupported provider')) {
      return false;
    }
    return 'unknown';
  } catch {
    return 'unknown';
  }
}

export function mapOAuthError(error: { message?: string; code?: string } | null): OAuthFailReason {
  const message = (error?.message ?? '').toLowerCase();
  const code = error?.code ?? '';

  if (code === 'access_denied' || message.includes('access_denied') || message.includes('denied')) {
    return 'cancelled';
  }

  if (
    message.includes('provider is not enabled') ||
    message.includes('unsupported provider') ||
    message.includes('provider not enabled')
  ) {
    return 'unavailable';
  }

  if (
    code === 'identity_already_exists' ||
    message.includes('already registered') ||
    message.includes('already exists')
  ) {
    return 'exists';
  }

  return 'error';
}
