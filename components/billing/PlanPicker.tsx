'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button, Typography, buttonVariants } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { CheckmarkCircle02Icon } from '@hugeicons/core-free-icons';
import { OfferModal } from '@/components/billing/OfferModal';
import { useSession } from '@/hooks/useSession';
import {
  BILLING_OFFERS,
  formatOfferPrice,
  lessonsOfferPath,
  type BillingOffer,
} from '@/lib/billing/catalog';

function visiblePlans(offers: BillingOffer[]) {
  const paid = offers.filter((offer) => offer.kind !== 'included');
  const featured = paid.filter((offer) => offer.featured);
  const rest = paid.filter((offer) => !offer.featured);
  return [...featured, ...rest];
}

function offerHref(offer: BillingOffer) {
  const slug = offer.unlocks.find((item) => item !== '*');
  if (slug) return `/modules/${slug}`;
  return '/lessons';
}

function continueHref(offer: BillingOffer) {
  const slug = offer.unlocks.find((item) => item !== '*');
  if (slug) return `/packages?module=${encodeURIComponent(slug)}`;
  return '/packages';
}

function planCaption(offer: BillingOffer) {
  if (offer.kind === 'included') return 'With your account';
  if (offer.kind === 'bundle') return 'Every lesson';
  return 'One lesson';
}

function TierPrice({ offer, featured }: { offer: BillingOffer; featured: boolean }) {
  const paid = offer.priceCents > 0;
  const amount = paid ? String(Math.round(offer.priceCents / 100)) : 'Included';
  const suffix = !paid ? null : offer.interval === 'month' ? '/mo' : offer.interval === 'year' ? '/yr' : 'once';
  const quiet = featured ? 'text-white/80' : 'text-muted';

  return (
    <div className="flex items-start gap-1">
      {paid ? <span className={`pt-2 text-lg font-medium ${featured ? 'text-white' : 'text-foreground'}`}>$</span> : null}
      <span className={`font-semibold tracking-tight ${paid ? 'text-5xl leading-none' : 'text-4xl leading-none'}`}>
        {amount}
      </span>
      {suffix ? <span className={`self-end pb-1 text-sm ${quiet}`}>{suffix}</span> : null}
    </div>
  );
}

function TierCard({
  offer,
  featured,
  account,
  owned,
  busy,
  disabled,
  onOpen,
}: {
  offer: BillingOffer;
  featured: boolean;
  account?: boolean;
  owned?: boolean;
  busy?: boolean;
  disabled?: boolean;
  onOpen: () => void;
}) {
  const className = `flex h-full w-full cursor-pointer flex-col gap-5 rounded-lg border-0 p-5 text-left font-[inherit] shadow-[0_10px_28px_-18px_rgba(15,23,42,0.45)] transition-transform hover:-translate-y-0.5 disabled:cursor-wait disabled:hover:translate-y-0 ${
    featured
      ? 'bg-brand text-[var(--brand-foreground)]'
      : 'bg-default/30 text-foreground hover:bg-default/45'
  }`;

  const body = (
    <>
      <div className="flex flex-col gap-2">
        <TierPrice offer={offer} featured={featured} />
        <p className={`text-sm ${featured ? 'text-white/80' : 'text-muted'}`}>{planCaption(offer)}</p>
      </div>
      <ul className="flex flex-col gap-3">
        {offer.details.map((detail) => (
          <li key={detail} className="flex items-start gap-2.5 text-sm">
            <HugeiconsIcon icon={CheckmarkCircle02Icon} size={18} strokeWidth={1.75} className="mt-0.5 shrink-0" />
            <span>{detail}</span>
          </li>
        ))}
      </ul>
      {account ? (
        <span
          className={`mt-auto w-fit rounded-full px-3 py-1.5 text-sm ${
            featured
              ? 'bg-white/15 text-white'
              : owned
                ? 'bg-brand/10 text-brand'
                : 'bg-foreground/5 text-foreground'
          }`}
        >
          {busy ? 'Opening…' : owned ? 'Open' : 'Continue'}
        </span>
      ) : null}
    </>
  );

  return (
    <li className="grid h-full grid-rows-[auto_1fr] gap-4">
      <div className="flex min-h-24 flex-col gap-1 px-1">
        <h3 className="text-2xl font-semibold tracking-tight text-foreground">{offer.title}</h3>
        <p className="text-sm text-muted">{offer.summary}</p>
      </div>
      <button type="button" onClick={onOpen} className={className} disabled={disabled}>
        {body}
      </button>
    </li>
  );
}

export function PlanPicker({
  variant,
  offers = BILLING_OFFERS,
  highlightSlug,
  entitledKeys,
  heading,
  intro,
  onSelect,
  busyKey,
  layout = 'list',
  moreHref,
  moreLabel,
}: {
  variant: 'marketing' | 'account';
  offers?: BillingOffer[];
  highlightSlug?: string | null;
  entitledKeys?: Iterable<string>;
  heading?: string;
  intro?: string;
  onSelect?: (offerKey: string) => void;
  busyKey?: string | null;
  layout?: 'list' | 'tiers';
  moreHref?: string;
  moreLabel?: string;
}) {
  const router = useRouter();
  const { session } = useSession();
  const signedIn = Boolean(session);
  const entitled = new Set(entitledKeys ?? []);
  const plans = layout === 'tiers' ? offers : visiblePlans(offers);
  const [guestOffer, setGuestOffer] = useState<BillingOffer | null>(null);

  const openTier = (offer: BillingOffer) => {
    if (variant === 'account') {
      if (entitled.has(offer.key)) {
        router.push(offerHref(offer));
        return;
      }
      onSelect?.(offer.key);
      return;
    }
    if (signedIn) {
      router.push(lessonsOfferPath(offer.key));
      return;
    }
    setGuestOffer(offer);
  };

  if (layout === 'tiers') {
    return (
      <section id="pricing" className="flex scroll-mt-[var(--app-navbar-height)] flex-col gap-12">
        {heading || intro || (moreHref && moreLabel) ? (
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            {heading || intro ? (
              <div className="flex max-w-xl flex-col gap-2">
                {heading ? (
                  <Typography type="h3" weight="normal">
                    {heading}
                  </Typography>
                ) : null}
                {intro ? (
                  <Typography type="body" color="muted">
                    {intro}
                  </Typography>
                ) : null}
              </div>
            ) : null}
            {moreHref && moreLabel ? (
              <Link href={moreHref} className="text-sm text-foreground underline-offset-4 hover:underline">
                {moreLabel}
              </Link>
            ) : null}
          </div>
        ) : null}

        <ul className="grid grid-cols-1 items-stretch gap-x-5 gap-y-10 sm:grid-cols-2 xl:grid-cols-4">
          {plans.map((offer) => {
            const featured = highlightSlug
              ? offer.unlocks.includes(highlightSlug) && offer.kind !== 'bundle'
              : offer.featured === true;
            return (
              <TierCard
                key={offer.key}
                offer={offer}
                featured={featured}
                account={variant === 'account'}
                owned={entitled.has(offer.key)}
                busy={busyKey === offer.key}
                disabled={Boolean(busyKey)}
                onOpen={() => openTier(offer)}
              />
            );
          })}
        </ul>

        <OfferModal offer={guestOffer} mode="guest" onClose={() => setGuestOffer(null)} />
      </section>
    );
  }

  return (
    <section id="pricing" className="flex scroll-mt-[var(--app-navbar-height)] flex-col gap-10">
      {heading || intro ? (
        <div className="flex max-w-lg flex-col gap-3">
          {heading ? (
            <Typography type="h4" weight="normal">
              {heading}
            </Typography>
          ) : null}
          {intro ? (
            <Typography type="body" color="muted">
              {intro}
            </Typography>
          ) : null}
          <Typography type="body-sm" color="muted">
            Foundation, diary, and practice stay open with your account.
          </Typography>
        </div>
      ) : null}

      <ul className="flex flex-col">
        {plans.map((offer, index) => {
          const highlighted = highlightSlug
            ? offer.unlocks.includes(highlightSlug) && offer.kind !== 'bundle'
            : offer.featured === true;
          const owned = entitled.has(offer.key);
          const price = formatOfferPrice(offer);

          return (
            <li
              key={offer.key}
              className={`flex flex-col gap-6 border-t border-foreground/10 py-8 sm:flex-row sm:items-end sm:justify-between sm:gap-10 ${
                index === plans.length - 1 ? 'border-b' : ''
              }`}
            >
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <Typography type="h4" weight="normal" className="tracking-tight">
                    {offer.title}
                  </Typography>
                  <span className="text-2xl font-normal tracking-tight text-foreground">{price}</span>
                </div>
                <Typography type="body-sm" color="muted" className="max-w-md">
                  {offer.summary}
                </Typography>
              </div>

              <div className="shrink-0">
                {variant === 'marketing' ? (
                  signedIn ? (
                    <Link
                      href={owned ? offerHref(offer) : continueHref(offer)}
                      className={buttonVariants({
                        size: 'sm',
                        variant: highlighted || (!highlightSlug && offer.featured) ? 'primary' : 'outline',
                      })}
                    >
                      {owned ? 'Open' : 'Continue'}
                    </Link>
                  ) : null
                ) : owned ? (
                  <Link href={offerHref(offer)} className={buttonVariants({ size: 'sm', variant: 'outline' })}>
                    Open
                  </Link>
                ) : (
                  <Button
                    size="sm"
                    variant={highlighted || (!highlightSlug && offer.featured) ? 'primary' : 'outline'}
                    isPending={busyKey === offer.key}
                    isDisabled={Boolean(busyKey)}
                    onPress={() => onSelect?.(offer.key)}
                  >
                    Continue
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {variant === 'marketing' && !signedIn ? (
        <div>
          <Link href="/signup" className={buttonVariants({ size: 'sm', variant: 'primary' })}>
            Create an account
          </Link>
        </div>
      ) : null}
    </section>
  );
}
