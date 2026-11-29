'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Typography, buttonVariants } from '@heroui/react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  ArrowRight01Icon,
  PencilEdit02Icon,
} from '@hugeicons/core-free-icons';
import UserAvatar from '@/components/ui/UserAvatar';
import UserPageShell from '@/components/layout/UserPageShell';
import AchievementBadge from '@/components/user/AchievementBadge';
import { useSession } from '@/hooks/useSession';
import { certificateHref } from '@/lib/certificateHref';
import { fullNameFromUser } from '@/lib/userName';
import type { ModuleBadge } from '@/lib/moduleBadges';
import {
  ONBOARDING_PRACTICE_TIMES,
  ONBOARDING_RESOURCES,
  labelFor,
} from '@/lib/onboarding';

type ProfileUser = NonNullable<ReturnType<typeof useSession>['session']>['user'];

type ProfileData = {
  onboarding: {
    completed: boolean;
    preferredResources: string[];
    practiceTime: string | null;
    concernDetails: string | null;
    goals: string | null;
  };
  activity: {
    lessonsCompleted: number;
    totalLessons: number;
    assessmentsCompleted: number;
    diaryEntries: number;
    recent: Array<{
      id: string;
      type: string;
      title: string;
      at: string;
    }>;
  };
  achievements: Array<{
    id: string;
    slug: string;
    title: string;
    earnedAt: string | null;
    badge?: ModuleBadge | null;
    certificateKey: string | null;
  }>;
  purchases: Array<{
    key: string;
    module: string;
    purchasedAt: string | null;
    packageTitle: string;
    expiresAt: string | null;
    completedAt: string | null;
  }>;
};

function ChipList({ items }: { items: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item) => (
        <span key={item} className="rounded-full bg-default/40 px-3 py-1.5 text-sm">
          {item}
        </span>
      ))}
    </div>
  );
}

function ActivityDate({ value }: { value: string }) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return (
    <Typography type="body-xs" color="muted" className="shrink-0">
      {date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
    </Typography>
  );
}

function Metric({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="flex flex-col gap-1">
      <Typography type="h4" weight="normal">
        {value}
      </Typography>
      <Typography type="body-xs" color="muted">
        {label}
      </Typography>
    </div>
  );
}

function tableDate(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function ProfileView({ user }: { user: ProfileUser }) {
  const [data, setData] = useState<ProfileData | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const controller = new AbortController();
    void fetch('/api/user/profile', { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        const body = await response.json().catch(() => ({}));
        if (!response.ok) {
          throw new Error(typeof body.error === 'string' ? body.error : 'Could not load your profile.');
        }
        setData(body as ProfileData);
      })
      .catch((err) => {
        if (err instanceof Error && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Could not load your profile.');
      });
    return () => controller.abort();
  }, []);

  const onboarding = data?.onboarding;
  const focus =
    onboarding?.concernDetails
      ?.split(';')
      .map((item) => item.trim())
      .filter(Boolean) ?? [];
  const support =
    onboarding?.preferredResources
      .map((id) => labelFor(ONBOARDING_RESOURCES, id))
      .filter((item): item is string => Boolean(item)) ?? [];
  const practiceTime = labelFor(ONBOARDING_PRACTICE_TIMES, onboarding?.practiceTime);

  return (
    <UserPageShell wide="75">
      {error ? (
        <Typography type="body-sm" className="text-danger">
          {error}
        </Typography>
      ) : null}

      {data ? (
        <div className="flex flex-col gap-10">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <UserAvatar user={user} className="size-16 shrink-0 bg-default/40 text-lg" />
            <div className="min-w-0 flex-1">
              <Typography type="h4" weight="normal" className="truncate">
                {fullNameFromUser(user, 'Not provided')}
              </Typography>
              <Typography type="body-sm" color="muted" className="truncate">
                {user.email}
              </Typography>
            </div>
            <Link
              href="/settings?tab=profile"
              className={`${buttonVariants({ size: 'sm', variant: 'outline' })} w-fit shrink-0`}
            >
              <HugeiconsIcon icon={PencilEdit02Icon} size={16} strokeWidth={1.5} />
              Edit
            </Link>
          </div>

          <section className="flex flex-col gap-4">
            <div className="flex items-end justify-between gap-4">
              <div>
                <Typography type="h4" weight="normal">
                  Purchases
                </Typography>
                <Typography type="body-sm" color="muted">
                  Modules you have opened, and when that access ends.
                </Typography>
              </div>
              <Link href="/pricing" className="inline-flex shrink-0 items-center gap-1 text-sm text-brand hover:opacity-70">
                View pricing
                <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={1.5} />
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[52rem] text-left text-sm">
                <thead>
                  <tr className="border-b border-foreground/10 text-xs text-muted">
                    <th className="px-5 py-3 font-medium">Module Purchased</th>
                    <th className="px-5 py-3 font-medium">Date Purchased</th>
                    <th className="px-5 py-3 font-medium">Package Purchased</th>
                    <th className="px-5 py-3 font-medium">Package Expiration Date</th>
                    <th className="px-5 py-3 font-medium">Module Completed</th>
                  </tr>
                </thead>
                <tbody>
                  {data.purchases.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-3.5 text-muted">
                        No purchases yet.
                      </td>
                    </tr>
                  ) : (
                    data.purchases.map((purchase) => (
                      <tr key={purchase.key} className="border-b border-foreground/10 last:border-b-0">
                        <td className="px-5 py-3.5">{purchase.module}</td>
                        <td className="px-5 py-3.5 text-muted">{tableDate(purchase.purchasedAt)}</td>
                        <td className="px-5 py-3.5 text-muted">{purchase.packageTitle}</td>
                        <td className="px-5 py-3.5 text-muted">{tableDate(purchase.expiresAt)}</td>
                        <td className="px-5 py-3.5 text-muted">{tableDate(purchase.completedAt)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <div className="flex flex-wrap gap-x-12 gap-y-6">
            <Metric
              value={
                data.activity.totalLessons > 0
                  ? `${data.activity.lessonsCompleted}/${data.activity.totalLessons}`
                  : data.activity.lessonsCompleted
              }
              label="Chapters complete"
            />
            <Metric value={data.activity.diaryEntries} label="Diary entries" />
          </div>

          {data.achievements.length > 0 ? (
            <section className="flex flex-col gap-4">
              <div>
                <Typography type="h4" weight="normal">
                  Achievements
                </Typography>
                <Typography type="body-sm" color="muted">
                  Earned by completing a module.
                </Typography>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-4">
                {data.achievements.map((achievement) => (
                  <AchievementBadge
                    key={achievement.id}
                    title={achievement.title}
                    earnedAt={achievement.earnedAt}
                    badge={achievement.badge}
                    href={achievement.certificateKey ? certificateHref(achievement.certificateKey) : undefined}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <div className="grid gap-8 lg:grid-cols-2">
            <section className="flex flex-col gap-4">
              <Typography type="h4" weight="normal">
                Program priorities
              </Typography>
              <div className="flex flex-col gap-5">
                {onboarding?.goals ? (
                  <div className="flex flex-col gap-2">
                    <Typography type="body-xs" color="muted">
                      Goal
                    </Typography>
                    <Typography type="body-sm" className="whitespace-pre-line leading-6">
                      {onboarding.goals}
                    </Typography>
                  </div>
                ) : null}
                {focus.length > 0 ? (
                  <div className="flex flex-col gap-2">
                    <Typography type="body-xs" color="muted">
                      Focus areas
                    </Typography>
                    <ChipList items={focus} />
                  </div>
                ) : null}
                {support.length > 0 || practiceTime ? (
                  <div className="flex flex-col gap-2">
                    <Typography type="body-xs" color="muted">
                      Preferred support
                    </Typography>
                    <ChipList
                      items={[...support, ...(practiceTime ? [`Practice time: ${practiceTime}`] : [])]}
                    />
                  </div>
                ) : null}
                {!onboarding?.completed ? (
                  <div className="flex flex-col items-start gap-3">
                    <Typography type="body-sm">Program priorities are not set yet.</Typography>
                    <Typography type="body-xs" color="muted">
                      Complete onboarding to add your goals and focus areas.
                    </Typography>
                    <Link href="/onboarding" className={buttonVariants({ size: 'sm', variant: 'primary' })}>
                      Complete onboarding
                    </Link>
                  </div>
                ) : !onboarding.goals && focus.length === 0 && support.length === 0 && !practiceTime ? (
                  <Typography type="body-sm" color="muted">
                    No program priorities are saved yet.
                  </Typography>
                ) : null}
              </div>
            </section>

            <section className="flex flex-col gap-4">
              <Typography type="h4" weight="normal">
                Recent activity
              </Typography>
              <div className="flex flex-col gap-4">
                {data.activity.recent.filter((item) => item.type !== 'Check-in').length > 0 ? (
                  <ul className="flex flex-col gap-4">
                    {data.activity.recent
                      .filter((item) => item.type !== 'Check-in')
                      .map((item) => (
                      <li key={item.id} className="flex items-start justify-between gap-4">
                        <div className="min-w-0">
                          <Typography type="body-sm" className="truncate">
                            {item.title}
                          </Typography>
                          <Typography type="body-xs" color="muted">
                            {item.type}
                          </Typography>
                        </div>
                        <ActivityDate value={item.at} />
                      </li>
                    ))}
                  </ul>
                ) : (
                  <Typography type="body-sm" color="muted">
                    Completed chapters and diary entries will appear here.
                  </Typography>
                )}
              </div>
            </section>
          </div>

          <nav className="flex flex-wrap gap-x-6 gap-y-3" aria-label="Profile actions">
            {[
              { href: '/lessons', label: 'Open modules' },
              { href: '/diary', label: 'Open diary' },
              { href: '/practice', label: 'Open practice' },
            ].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="inline-flex items-center gap-1 text-sm hover:opacity-65"
              >
                {item.label}
                <HugeiconsIcon icon={ArrowRight01Icon} size={16} strokeWidth={1.5} className="text-muted" />
              </Link>
            ))}
          </nav>
        </div>
      ) : (
        <div className="h-48 animate-pulse rounded-lg bg-default/30" />
      )}
    </UserPageShell>
  );
}

export default function ProfilePage() {
  const { session, loading, error } = useSession();

  if (loading) {
    return (
      <UserPageShell wide="75">
        <div className="h-64 animate-pulse rounded-lg bg-default/30" />
      </UserPageShell>
    );
  }

  if (!session) {
    return (
      <UserPageShell wide="75">
        <Typography type="body-sm">{error || 'Could not load your profile.'}</Typography>
      </UserPageShell>
    );
  }

  return <ProfileView user={session.user} />;
}
