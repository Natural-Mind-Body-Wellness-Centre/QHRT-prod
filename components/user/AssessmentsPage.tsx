'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Typography, buttonVariants } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import { ArrowRight01Icon, SquareLock02Icon } from '@hugeicons/core-free-icons';
import AppCard from '@/components/ui/AppCard';
import CoverWash from '@/components/ui/CoverWash';
import { AssessmentGridSkeleton } from '@/components/layout/PageSkeleton';
import UserPageShell, { PageHeader } from '@/components/layout/UserPageShell';
import { useSession } from '@/hooks/useSession';
import { lessonsOfferPath, offerKeyForModule } from '@/lib/billing/catalog';
import type { LearningModule } from '@/lib/modules';

function lessonLabel(module: LearningModule) {
  const count = module.lessons.length;
  if (count <= 0) return 'No chapters yet';
  const done = module.lessons.filter((lesson) => lesson.completedAt).length;
  return `${done} of ${count} chapters`;
}

function LessonCard({ module, recommended = false }: { module: LearningModule; recommended?: boolean }) {
  const locked = module.access === 'locked';
  const href = locked ? lessonsOfferPath(offerKeyForModule(module.slug)) : `/modules/${module.slug}`;

  return (
    <AppCard
      className={`flex h-full flex-col overflow-hidden p-0 ${
        locked ? 'bg-default/15 ring-1 ring-foreground/8' : ''
      }`}
    >
      <div className={locked ? 'grayscale opacity-45' : ''}>
        <CoverWash seed={module.slug} band />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        {recommended ? (
          <span className="w-fit rounded-full bg-brand/10 px-2.5 py-1 text-xs text-brand">
            Recommended
          </span>
        ) : null}
        <Typography
          type="body"
          className={`font-medium tracking-tight ${locked ? 'text-muted' : ''}`}
        >
          {module.title}
        </Typography>
        {module.description ? (
          <Typography
            type="body-sm"
            color="muted"
            className={`line-clamp-3 ${locked ? 'opacity-65' : ''}`}
          >
            {module.description}
          </Typography>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
          {locked ? (
            <span className="flex items-center gap-1.5 text-xs text-muted">
              <HugeiconsIcon icon={SquareLock02Icon} size={14} strokeWidth={1.75} />
              Locked
            </span>
          ) : (
            <Typography type="body-xs" color="muted">
              {lessonLabel(module)}
            </Typography>
          )}
          <Link
            href={href}
            className={`${buttonVariants({ size: 'sm', variant: locked ? 'outline' : 'primary' })} ${
              locked ? 'opacity-70' : ''
            }`}
            aria-label={locked ? `${module.title} is not open yet. Continue to open it.` : undefined}
          >
            {locked ? 'Continue' : 'Open'}
          </Link>
        </div>
      </div>
    </AppCard>
  );
}

function LessonSection({
  title,
  modules,
  recommendedId,
  href,
}: {
  title: string;
  modules: LearningModule[];
  recommendedId?: string;
  href: string;
}) {
  if (modules.length === 0) return null;
  return (
    <section className="flex flex-col gap-4">
      <Link href={href} className="group flex w-fit items-center gap-1.5 hover:opacity-70">
        <Typography type="h4" weight="normal">
          {title}
        </Typography>
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          size={19}
          strokeWidth={1.5}
          className="transition-transform group-hover:translate-x-0.5"
        />
      </Link>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {modules.map((module) => (
          <LessonCard
            key={module.id}
            module={module}
            recommended={module.id === recommendedId}
          />
        ))}
      </div>
    </section>
  );
}

export default function AssessmentsPage() {
  const searchParams = useSearchParams();
  const { session, loading: sessionLoading } = useSession();
  const [modules, setModules] = useState<LearningModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const userId = session?.user.id;

  useEffect(() => {
    if (sessionLoading) return;
    if (!userId) return;

    const controller = new AbortController();

    (async () => {
      try {
        const res = await fetch('/api/modules', { signal: controller.signal });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(typeof data.error === 'string' ? data.error : 'Could not load modules.');
        }
        setModules(data.modules ?? []);
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        console.error('[Modules] Failed to fetch modules:', err);
        setError(err instanceof Error ? err.message : 'Unknown error');
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    })();

    return () => controller.abort();
  }, [userId, sessionLoading]);

  if (sessionLoading || (session && loading)) {
    return <AssessmentGridSkeleton />;
  }

  const recommended =
    modules.find(
      (module) =>
        module.slug !== 'qhrt-foundation' &&
        module.access === 'open' &&
        module.lessons.some((lesson) => !lesson.completedAt)
    ) ??
    modules.find((module) => module.slug === 'sleep') ??
    modules.find((module) => module.slug !== 'qhrt-foundation') ??
    modules[0];
  const recommendedModules = recommended ? [recommended] : [];
  const availableModules = modules.filter(
    (module) => module.access !== 'locked' && module.id !== recommended?.id
  );
  const exploreModules = modules.filter(
    (module) => module.access === 'locked' && module.id !== recommended?.id
  );
  const view = searchParams.get('view');
  const filteredView =
    view === 'recommended' || view === 'available' || view === 'more' ? view : null;
  const filteredModules =
    filteredView === 'recommended'
      ? recommendedModules
      : filteredView === 'available'
        ? modules.filter((module) => module.access !== 'locked')
        : filteredView === 'more'
          ? modules.filter((module) => module.access === 'locked')
          : [];
  const filteredTitle =
    filteredView === 'recommended'
      ? 'Recommended next'
      : filteredView === 'available'
        ? 'Available to you'
        : 'More to explore';

  return (
    <UserPageShell wide="75">
      <PageHeader
        title="Modules"
        subtitle="Lessons sit inside each module. A module is organized into chapters."
      />

      {error ? (
        <Typography type="body-sm" className="text-danger">
          {error}
        </Typography>
      ) : null}

      {modules.length === 0 ? (
        <AppCard className="p-6">
          <Typography type="body-sm" color="muted">
            No modules yet.
          </Typography>
        </AppCard>
      ) : filteredView ? (
        <div className="flex flex-col gap-6">
          <Link href="/lessons" className="w-fit text-sm text-muted hover:text-foreground">
            All modules
          </Link>
          <LessonSection
            title={filteredTitle}
            modules={filteredModules}
            recommendedId={filteredView === 'recommended' ? recommended?.id : undefined}
            href={`/lessons?view=${filteredView}`}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-12">
          <LessonSection
            title="Recommended next"
            modules={recommendedModules}
            recommendedId={recommended?.id}
            href="/lessons?view=recommended"
          />
          <LessonSection
            title="Available to you"
            modules={availableModules}
            href="/lessons?view=available"
          />
          <LessonSection
            title="More to explore"
            modules={exploreModules}
            href="/lessons?view=more"
          />
        </div>
      )}
    </UserPageShell>
  );
}
