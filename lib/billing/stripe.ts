import Stripe from 'stripe';

export function stripeSecretKey(): string {
  return process.env.STRIPE_SECRET_KEY?.trim() ?? '';
}

export function stripeWebhookSecret(): string {
  return process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? '';
}

export function billingDemoForced(): boolean {
  const raw = process.env.BILLING_DEMO?.trim().toLowerCase();
  return raw === '1' || raw === 'true' || raw === 'yes';
}

export function stripeCheckoutEnabled(): boolean {
  return Boolean(stripeSecretKey()) && !billingDemoForced();
}

export function getStripe(): Stripe | null {
  const key = stripeSecretKey();
  if (!key) return null;
  return new Stripe(key);
}
