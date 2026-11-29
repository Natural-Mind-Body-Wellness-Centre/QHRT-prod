export type OfferKind = 'included' | 'module' | 'bundle';
export type BillingInterval = null | 'month' | 'year';

export type BillingOffer = {
  key: string;
  kind: OfferKind;
  title: string;
  summary: string;
  details: string[];
  priceCents: number;
  currency: 'usd';
  interval: BillingInterval;
  /** Module slugs this offer unlocks. `['*']` is the full program. */
  unlocks: string[];
  featured?: boolean;
  badge?: string;
};

export const INCLUDED_MODULE_SLUGS = ['qhrt-foundation'] as const;

export const PROGRAM_OFFER_KEY = 'program';

export const BILLING_OFFERS: BillingOffer[] = [
  {
    key: 'included',
    kind: 'included',
    title: 'Foundation',
    summary: 'Starting Out and the QHRT Foundation lesson stay open with your account.',
    details: [
      'Diary, practice, and check-ins',
      'Starting Out',
      'QHRT Foundation lesson',
      'Open with your account',
    ],
    priceCents: 0,
    currency: 'usd',
    interval: null,
    unlocks: [...INCLUDED_MODULE_SLUGS],
  },
  {
    key: 'module-sleep',
    kind: 'module',
    title: 'Sleep',
    summary: 'Introduction, check-in, and a guided reflection.',
    details: [
      'Opens the Sleep lesson',
      'Introduction and check-in',
      'Guided reflection',
      'One payment',
    ],
    priceCents: 3900,
    currency: 'usd',
    interval: null,
    unlocks: ['sleep'],
  },
  {
    key: 'module-life-transitions',
    kind: 'module',
    title: 'Life Transitions',
    summary: 'Support for change, in the same form as Sleep.',
    details: [
      'Opens the Life Transitions lesson',
      'Introduction and check-in',
      'Guided reflection',
      'One payment',
    ],
    priceCents: 3900,
    currency: 'usd',
    interval: null,
    unlocks: ['life-transitions'],
  },
  {
    key: PROGRAM_OFFER_KEY,
    kind: 'bundle',
    title: 'Everything',
    summary: 'Sleep, Life Transitions, and lessons added later. One payment.',
    details: [
      'Everything in Sleep',
      'Everything in Life Transitions',
      'Lessons added later',
      'One payment',
    ],
    priceCents: 8900,
    currency: 'usd',
    interval: null,
    unlocks: ['*'],
    featured: true,
  },
];

export const PACKAGES_HEADING = 'Access';

export const PACKAGES_INTRO =
  'Start with Foundation. Add a lesson, or open all of them.';

export function getOffer(key: string): BillingOffer | undefined {
  return BILLING_OFFERS.find((offer) => offer.key === key);
}

export function purchasableOffers(): BillingOffer[] {
  return BILLING_OFFERS.filter((offer) => offer.kind !== 'included');
}

export function formatOfferPrice(offer: BillingOffer): string {
  if (offer.priceCents <= 0) return 'Included';
  const amount = (offer.priceCents / 100).toLocaleString('en-US', {
    style: 'currency',
    currency: offer.currency.toUpperCase(),
    maximumFractionDigits: 0,
  });
  if (offer.interval === 'month') return `${amount} / month`;
  if (offer.interval === 'year') return `${amount} / year`;
  return amount;
}

export function offerUnlocksModule(offer: BillingOffer, moduleSlug: string): boolean {
  if (offer.unlocks.includes('*')) return true;
  return offer.unlocks.includes(moduleSlug);
}

export function offersForModule(moduleSlug: string): BillingOffer[] {
  if ((INCLUDED_MODULE_SLUGS as readonly string[]).includes(moduleSlug)) {
    return BILLING_OFFERS.filter((offer) => offer.key === 'included');
  }
  return purchasableOffers().filter((offer) => offerUnlocksModule(offer, moduleSlug));
}

export function moduleAccessFromKeys(
  moduleSlug: string,
  entitledKeys: Iterable<string>
): 'open' | 'locked' {
  if ((INCLUDED_MODULE_SLUGS as readonly string[]).includes(moduleSlug)) return 'open';
  const keys = new Set(entitledKeys);
  if (keys.has(PROGRAM_OFFER_KEY)) return 'open';
  for (const offer of BILLING_OFFERS) {
    if (!keys.has(offer.key)) continue;
    if (offerUnlocksModule(offer, moduleSlug)) return 'open';
  }
  return 'locked';
}

export function offerKeyForModule(moduleSlug: string): string {
  const direct = `module-${moduleSlug}`;
  if (getOffer(direct)) return direct;
  return PROGRAM_OFFER_KEY;
}

export function lessonsOfferPath(offerKey: string): string {
  return `/lessons?offer=${encodeURIComponent(offerKey)}`;
}

export function packagesPath(moduleSlug?: string | null): string {
  if (!moduleSlug) return '/packages';
  return `/packages?module=${encodeURIComponent(moduleSlug)}`;
}

export function publicOfferView(offer: BillingOffer) {
  return {
    key: offer.key,
    kind: offer.kind,
    title: offer.title,
    summary: offer.summary,
    details: offer.details,
    price: formatOfferPrice(offer),
    priceCents: offer.priceCents,
    interval: offer.interval,
    unlocks: offer.unlocks,
    featured: offer.featured === true,
    badge: offer.badge ?? null,
  };
}

export type PublicOffer = ReturnType<typeof publicOfferView>;
