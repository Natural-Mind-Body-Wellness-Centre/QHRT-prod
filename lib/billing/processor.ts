import { helcimPayEnabled } from '@/lib/billing/helcim';
import { billingDemoForced, stripeCheckoutEnabled } from '@/lib/billing/stripe';

export type BillingProvider = 'helcim' | 'stripe' | 'demo';

export function activeBillingProvider(): BillingProvider {
  if (billingDemoForced()) return 'demo';
  if (helcimPayEnabled()) return 'helcim';
  if (stripeCheckoutEnabled()) return 'stripe';
  return 'demo';
}
