import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { supabaseKeysAreConfigured } from '@/lib/authErrors';
import {
  copyCookies,
  googleProviderEnabled,
  mapOAuthError,
  OAUTH_FROM_COOKIE,
  oauthFailUrl,
  oauthFromCookieOptions,
  parseOAuthFrom,
} from '@/lib/authOAuth';
import { appOrigin } from '@/lib/appOrigin';
import { rateLimit } from '@/lib/rateLimiter';
import { createRequestClient } from '@/lib/supabaseClient';

export async function GET(request: NextRequest) {
  const from = parseOAuthFrom(request.nextUrl.searchParams.get('from'));
  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const rl = await rateLimit(`${ip}:oauth-google`, 'auth');
  if (!rl.success) {
    return NextResponse.redirect(oauthFailUrl(request, from, 'limited'));
  }

  if (!supabaseKeysAreConfigured()) {
    return NextResponse.redirect(oauthFailUrl(request, from, 'unavailable'));
  }

  try {
    const pending: { name: string; value: string; options?: object }[] = [];
    const supabase = createRequestClient(request, (cookies) => {
      pending.push(...cookies);
    });

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${appOrigin(request)}/auth/callback`,
        skipBrowserRedirect: true,
        queryParams: {
          prompt: 'select_account',
        },
      },
    });

    if (error || !data.url) {
      console.error('[api/auth/oauth/google] signInWithOAuth failed:', error?.message, error?.code);
      return NextResponse.redirect(oauthFailUrl(request, from, mapOAuthError(error)));
    }

    const providerReady = await googleProviderEnabled(data.url);
    if (providerReady === false) {
      return NextResponse.redirect(oauthFailUrl(request, from, 'unavailable'));
    }

    const response = NextResponse.redirect(data.url);
    copyCookies(response, pending);
    response.cookies.set(
      OAUTH_FROM_COOKIE,
      from,
      oauthFromCookieOptions(request.nextUrl.protocol === 'https:')
    );
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[api/auth/oauth/google] GET:', message);
    return NextResponse.redirect(oauthFailUrl(request, from, 'error'));
  }
}
