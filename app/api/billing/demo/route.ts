import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { requireUser } from '@/lib/adminAuth';
import { apiError } from '@/lib/apiError';
import { getOffer, packagesPath } from '@/lib/billing/catalog';
import {
  applyEntitlementCookie,
  cookiesFromRequest,
  entitlementCookieValue,
  grantOffer,
} from '@/lib/billing/access';
import { activeBillingProvider } from '@/lib/billing/processor';
import { rateLimit } from '@/lib/rateLimiter';

export async function POST(request: NextRequest) {
  const userResult = await requireUser(request);
  if (userResult instanceof NextResponse) return userResult;
  if (!userResult) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  if (activeBillingProvider() !== 'demo') {
    return NextResponse.json(
      { error: 'Demo checkout is off while card checkout is configured.' },
      { status: 400 }
    );
  }

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const rl = await rateLimit(`${ip}:billing-demo`, 'auth');
  if (!rl.success) {
    return NextResponse.json({ error: 'Too many attempts. Wait a minute and try again.' }, { status: 429 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const offerKey = typeof body.offerKey === 'string' ? body.offerKey : '';
    const moduleSlug = typeof body.moduleSlug === 'string' ? body.moduleSlug : null;
    const offer = getOffer(offerKey);
    if (!offer || offer.kind === 'included') {
      return NextResponse.json({ error: 'That option cannot be unlocked this way.' }, { status: 400 });
    }

    const keys = await grantOffer({
      userId: userResult.user.id,
      offerKey: offer.key,
      source: 'demo',
      cookies: cookiesFromRequest(request),
    });

    const next = moduleSlug ? `${packagesPath(moduleSlug)}&unlocked=1` : '/packages?unlocked=1';
    const response = NextResponse.json({
      ok: true,
      next,
    });
    const cookie = await entitlementCookieValue(userResult.user.id, keys);
    applyEntitlementCookie(response, cookie, request.nextUrl.protocol === 'https:');
    return response;
  } catch (err) {
    return apiError(err, '[api/billing/demo] POST');
  }
}
