import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { requireUser } from '@/lib/adminAuth';
import { createUserClient, supabaseServer } from '@/lib/supabaseClient';
import { apiError } from '@/lib/apiError';
import { BILLING_OFFERS, INCLUDED_MODULE_SLUGS } from '@/lib/billing/catalog';
import { issueCertificateKey, moduleEarnedAt } from '@/lib/certificates';
import { cookiesFromRequest, entitledOfferKeys } from '@/lib/billing/access';
import { loadModules, withUserCompletions } from '@/lib/modules';

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function number(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string' && Boolean(item.trim()))
    : [];
}

function personalGoals(value: unknown): string | null {
  const raw = text(value);
  if (!raw) return null;
  const kept = raw
    .split('\n')
    .filter(
      (line) =>
        !line.startsWith('Preferred resources:') &&
        !line.startsWith('Experience:') &&
        !line.startsWith('Practice time:')
    )
    .join('\n')
    .trim();
  return kept || null;
}

function relatedTitle(value: unknown, fallback: string): string {
  const row = Array.isArray(value) ? value[0] : value;
  if (!row || typeof row !== 'object' || !('title' in row)) return fallback;
  return text(row.title) ?? fallback;
}

export async function GET(request: NextRequest) {
  const userResult = await requireUser(request);
  if (userResult instanceof NextResponse) return userResult;
  if (!userResult) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const userId = userResult.user.id;
    const db = createUserClient(request);
    const [
      progress,
      diary,
      assessments,
      lessons,
      lessonTotal,
      recentAssessments,
      recentLessons,
      recentDiary,
      entitlementKeys,
      entitlementRows,
    ] = await Promise.all([
      db
        .from('user_progress')
        .select(
          'intake_completed, presenting_concern, presenting_concern_other, stress_before, emotional_intensity_before, body_tension_before, regulation_issue, regulation_issue_other, sleep_quality, goals, intake_date'
        )
        .eq('user_id', userId)
        .maybeSingle(),
      db.from('diary_entries').select('id', { count: 'exact', head: true }).eq('user_id', userId),
      db.from('assessment_submissions').select('id', { count: 'exact', head: true }).eq('user_id', userId),
      db.from('module_lesson_completions').select('id', { count: 'exact', head: true }).eq('user_id', userId),
      db.from('module_lessons').select('id', { count: 'exact', head: true }).eq('is_active', true),
      db
        .from('assessment_submissions')
        .select('id, created_at, assessments(title)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(4),
      db
        .from('module_lesson_completions')
        .select('id, completed_at, module_lessons(title)')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(4),
      db
        .from('diary_entries')
        .select('id, entry_date, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(4),
      entitledOfferKeys(userId, cookiesFromRequest(request)),
      supabaseServer
        .from('billing_entitlements')
        .select('offer_key, granted_at, expires_at')
        .eq('user_id', userId),
    ]);

    const meta = (userResult.user.user_metadata ?? {}) as Record<string, unknown>;
    const row = progress.error ? null : progress.data;
    const moduleResult = await loadModules();
    const modules =
      'missing' in moduleResult
        ? []
        : await withUserCompletions(moduleResult.modules, userId);
    const achievements = await Promise.all(
      modules
        .filter((module) => moduleEarnedAt(module.lessons))
        .map(async (module) => {
          const earnedAt = moduleEarnedAt(module.lessons);
          let certificateKey: string | null = null;
          if (earnedAt) {
            try {
              const issued = await issueCertificateKey(userId, module.id, earnedAt);
              if (!('missing' in issued)) certificateKey = issued.key;
            } catch (err) {
              console.error('[api/user/profile] certificate key', err);
            }
          }
          return {
            id: module.id,
            slug: module.slug,
            title: module.title,
            badge: module.badge,
            earnedAt,
            certificateKey,
          };
        })
    );
    const entitlementByKey = new Map<string, { grantedAt: string | null; expiresAt: string | null }>();
    if (!entitlementRows.error) {
      for (const item of entitlementRows.data ?? []) {
        if (typeof item.offer_key !== 'string') continue;
        entitlementByKey.set(item.offer_key, {
          grantedAt: typeof item.granted_at === 'string' ? item.granted_at : null,
          expiresAt: typeof item.expires_at === 'string' ? item.expires_at : null,
        });
      }
    }
    const titleBySlug = new Map(modules.map((module) => [module.slug, module.title]));
    const completedAtBySlug = new Map<string, string>();
    for (const module of modules) {
      if (module.lessons.length === 0) continue;
      const finished = module.lessons.every((lesson) => Boolean(lesson.completedAt));
      if (!finished) continue;
      const latest = module.lessons
        .map((lesson) => lesson.completedAt)
        .filter((value): value is string => Boolean(value))
        .sort()
        .at(-1);
      if (latest) completedAtBySlug.set(module.slug, latest);
    }
    const included = new Set<string>(INCLUDED_MODULE_SLUGS);
    const purchasedOffers = BILLING_OFFERS.filter(
      (offer) => offer.kind !== 'included' && entitlementKeys.has(offer.key)
    );
    const moduleSlugs = BILLING_OFFERS.filter((offer) => offer.kind === 'module').flatMap((offer) =>
      offer.unlocks.filter((slug) => slug !== '*')
    );
    const purchases = moduleSlugs.flatMap((slug) => {
      if (included.has(slug)) return [];
      const direct = purchasedOffers.find((offer) => offer.unlocks.includes(slug));
      const bundle = purchasedOffers.find((offer) => offer.unlocks.includes('*'));
      const offer = direct ?? bundle;
      if (!offer) return [];
      const entitlement = entitlementByKey.get(offer.key);
      return [
        {
          key: slug,
          module: titleBySlug.get(slug) ?? offer.title,
          purchasedAt: entitlement?.grantedAt ?? null,
          packageTitle: offer.title,
          expiresAt: entitlement?.expiresAt ?? null,
          completedAt: completedAtBySlug.get(slug) ?? null,
        },
      ];
    });
    const recent = [
      ...(recentAssessments.error
        ? []
        : (recentAssessments.data ?? []).map((item) => ({
            id: `assessment-${item.id}`,
            type: 'Check-in',
            title: relatedTitle(item.assessments, 'QHRT check-in'),
            at: item.created_at,
          }))),
      ...(recentLessons.error
        ? []
        : (recentLessons.data ?? []).map((item) => ({
            id: `lesson-${item.id}`,
            type: 'Chapter',
            title: relatedTitle(item.module_lessons, 'QHRT lesson'),
            at: item.completed_at,
          }))),
      ...(recentDiary.error
        ? []
        : (recentDiary.data ?? []).map((item) => ({
            id: `diary-${item.id}`,
            type: 'Diary',
            title: 'Diary entry',
            at: item.created_at ?? `${item.entry_date}T12:00:00`,
          }))),
    ]
      .filter((item): item is { id: string; type: string; title: string; at: string } => Boolean(item.at))
      .sort((a, b) => b.at.localeCompare(a.at))
      .slice(0, 6);

    return NextResponse.json(
      {
        onboarding: {
          completed: Boolean(row?.intake_completed),
          age: number(meta.age),
          pronouns: text(meta.pronouns),
          referral: text(meta.referral_source),
          preferredResources: strings(meta.preferred_resources),
          experience: text(meta.experience_level),
          practiceTime: text(meta.practice_time),
          presentingConcern: text(row?.presenting_concern),
          concernDetails: text(row?.presenting_concern_other),
          sleepQuality: text(row?.sleep_quality),
          regulationIssue: text(row?.regulation_issue),
          regulationIssueOther: text(row?.regulation_issue_other),
          stress: number(row?.stress_before),
          emotionalIntensity: number(row?.emotional_intensity_before),
          bodyTension: number(row?.body_tension_before),
          goals: personalGoals(row?.goals),
          completedAt: text(row?.intake_date),
        },
        activity: {
          lessonsCompleted: lessons.error ? 0 : (lessons.count ?? 0),
          totalLessons: lessonTotal.error ? 0 : (lessonTotal.count ?? 0),
          assessmentsCompleted: assessments.error ? 0 : (assessments.count ?? 0),
          diaryEntries: diary.error ? 0 : (diary.count ?? 0),
          recent,
        },
        achievements,
        purchases,
      },
      { headers: { 'cache-control': 'private, no-store, max-age=0' } }
    );
  } catch (err) {
    return apiError(err, '[api/user/profile] GET');
  }
}
