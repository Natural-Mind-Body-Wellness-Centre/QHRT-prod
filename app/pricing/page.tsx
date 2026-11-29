import type { Metadata } from 'next';
import { PackageBoard } from '@/components/billing/PackageBoard';
import SiteFooter from '@/components/layout/SiteFooter';
import { PACKAGES_INTRO } from '@/lib/billing/catalog';

export const metadata: Metadata = {
  title: 'Pricing',
};

export default function PricingPage() {
  return (
    <div className="flex flex-1 flex-col bg-background">
      <section className="w-full bg-background py-16 sm:py-24">
        <div className="mx-auto w-full max-w-6xl px-6">
          <PackageBoard
            audience="guest"
            heading="What's right for you"
            intro={PACKAGES_INTRO}
            layout="tiers"
          />
        </div>
      </section>
      <div className="mx-auto flex w-full max-w-3xl flex-col px-6 lg:w-[60%] lg:max-w-none">
        <SiteFooter />
      </div>
    </div>
  );
}
