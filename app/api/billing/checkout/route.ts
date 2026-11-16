import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { requireUser } from '@/lib/adminAuth';
import { apiError } from '@/lib/apiError';
import { appOrigin } from '@/lib/appOrigin';
import { getOffer, lessonsOfferPath } from '@/lib/billing/catalog';
import { rememberStripeCustomer, stripeCustomerIdForUser } from '@/lib/billing/access';
import {
  applyHelcimCheckoutCookie,
  encodeHelcimCheckoutCookie,
  helcimCurrency,
  helcimInvoiceNumber,
  initializeHelcimPay,
} from '@/lib/billing/helcim';
import { activeBillingProvider } from '@/lib/billing/processor';
import { getStripe } from '@/lib/billing/stripe';
import { rateLimit } from '@/lib/rateLimiter';

export async function POST(request: NextRequest) {
  const userResult = await requireUser(request);
  if (userResult instanceof NextResponse) return userResult;
  if (!userResult) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown';
  const rl = await rateLimit(`${ip}:billing-checkout`, 'auth');
  if (!rl.success) {
    return NextResponse.json({ error: 'Too many attempts. Wait a minute and try again.' }, { status: 429 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const offerKey = typeof body.offerKey === 'string' ? body.offerKey : '';
    const moduleSlug = typeof body.moduleSlug === 'string' ? body.moduleSlug : null;
    const offer = getOffer(offerKey);
    if (!offer || offer.kind === 'included' || offer.priceCents <= 0) {
      return NextResponse.json({ error: 'That option cannot be purchased.' }, { status: 400 });
    }

    const origin = appOrigin(request);
    const provider = activeBillingProvider();

    if (provider === 'demo') {
      const confirm = new URL('/packages/confirm', origin);
      confirm.searchParams.set('offer', offer.key);
      if (moduleSlug) confirm.searchParams.set('module', moduleSlug);
      return NextResponse.json({
        provider: 'demo',
        url: `${confirm.pathname}${confirm.search}`,
        demo: true,
      });
    }

    if (provider === 'helcim') {
      const invoiceNumber = helcimInvoiceNumber(userResult.user.id, offer.key);
      const { checkoutToken, secretToken } = await initializeHelcimPay({
        amountCents: offer.priceCents,
        currency: helcimCurrency(),
        invoiceNumber,
      });
      const cookieValue = await encodeHelcimCheckoutCookie({
        checkoutToken,
        secretToken,
        userId: userResult.user.id,
        offerKey: offer.key,
        amountCents: offer.priceCents,
        currency: helcimCurrency(),
        invoiceNumber,
        exp: Date.now() + 60 * 60 * 1000,
      });
      const response = NextResponse.json({
        provider: 'helcim',
        checkoutToken,
        demo: false,
      });
      applyHelcimCheckoutCookie(response, cookieValue, origin.startsWith('https:'));
      return response;
    }

    const stripe = getStripe();
    if (!stripe) {
      return NextResponse.json({ error: 'Billing is not configured.' }, { status: 503 });
    }

    const existingCustomer = await stripeCustomerIdForUser(userResult.user.id);
    const metadata = {
      userId: userResult.user.id,
      offerKey: offer.key,
    };
    const cancelPath = lessonsOfferPath(offer.key);

    const session = await stripe.checkout.sessions.create({
      mode: offer.interval ? 'subscription' : 'payment',
      customer: existingCustomer || undefined,
      client_reference_id: userResult.user.id,
      metadata,
      success_url: `${origin}/api/billing/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${cancelPath}`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: offer.currency,
            unit_amount: offer.priceCents,
            product_data: {
              name: offer.title,
              description: offer.summary,
            },
            ...(offer.interval ? { recurring: { interval: offer.interval } } : {}),
          },
        },
      ],
    });

    if (typeof session.customer === 'string') {
      await rememberStripeCustomer(userResult.user.id, session.customer);
    }

    if (!session.url) {
      return NextResponse.json({ error: 'Could not start checkout.' }, { status: 502 });
    }

    return NextResponse.json({ provider: 'stripe', url: session.url, demo: false });
  } catch (err) {
    return apiError(err, '[api/billing/checkout] POST');
  }
}
