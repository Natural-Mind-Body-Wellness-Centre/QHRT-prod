import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import {
  copyCookies,
  mapOAuthError,
  OAUTH_FROM_COOKIE,
  oauthFailUrl,
  parseOAuthFrom,
} from '@/lib/authOAuth';
import { ensureDefaultUserRole } from '@/lib/ensureUserRole';
import { createRequestClient, supabaseServer } from '@/lib/supabaseClient';

function clearFromCookie(response: NextResponse) {
  response.cookies.set(OAUTH_FROM_COOKIE, '', { path: '/', maxAge: 0 });
}

export async function GET(request: NextRequest) {
  const from = parseOAuthFrom(request.cookies.get(OAUTH_FROM_COOKIE)?.value);
  const fail = (reason: ReturnType<typeof mapOAuthError>) => {
    const response = NextResponse.redirect(oauthFailUrl(request, from, reason));
    clearFromCookie(response);
    return response;
  };

  const providerError = request.nextUrl.searchParams.get('error');
  if (providerError) {
    const reason = providerError === 'access_denied' ? 'cancelled' : mapOAuthError({ code: providerError });
    return fail(reason);
  }

  const code = request.nextUrl.searchParams.get('code');
  if (!code) {
    return fail('error');
  }

  try {
    const pending: { name: string; value: string; options?: object }[] = [];
    const supabase = createRequestClient(request, (cookies) => {
      pending.push(...cookies);
    });

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      console.error('[auth/callback] exchangeCodeForSession failed:', error.message, error.code);
      return fail(mapOAuthError(error));
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return fail('error');
    }

    const role = await ensureDefaultUserRole(user.id);
    const { data: progress } = await supabaseServer
      .from('user_progress')
      .select('intake_completed')
      .eq('user_id', user.id)
      .maybeSingle();

    let dest = '/home';
    if (role === 'admin') dest = '/dashboard';
    else if (!progress?.intake_completed) dest = '/onboarding';

    const response = NextResponse.redirect(new URL(dest, request.nextUrl.origin));
    copyCookies(response, pending);
    clearFromCookie(response);
    return response;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[auth/callback] GET:', message);
    return fail('error');
  }
}
