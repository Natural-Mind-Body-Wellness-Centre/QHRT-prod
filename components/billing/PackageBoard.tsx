import { PlanPicker } from '@/components/billing/PlanPicker';
import { BILLING_OFFERS, type BillingOffer } from '@/lib/billing/catalog';

/** Guest and landing access list. */
export function PackageBoard({
  heading,
  intro,
  highlightSlug,
  offers = BILLING_OFFERS,
  layout = 'list',
  moreHref,
  moreLabel,
}: {
  audience?: 'guest' | 'member';
  offers?: BillingOffer[];
  highlightSlug?: string | null;
  heading?: string;
  intro?: string;
  layout?: 'list' | 'tiers';
  moreHref?: string;
  moreLabel?: string;
}) {
  return (
    <PlanPicker
      variant="marketing"
      offers={offers}
      heading={heading}
      intro={intro}
      highlightSlug={highlightSlug}
      layout={layout}
      moreHref={moreHref}
      moreLabel={moreLabel}
    />
  );
}
