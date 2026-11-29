import { missingRelation } from '@/lib/apiError';
import {
  badgeForModule,
  defaultPresetForSlug,
  inspectBadgeUpload,
  isBadgePreset,
  type BadgePreset,
  type ModuleBadge,
} from '@/lib/moduleBadges';
import { supabaseServer } from '@/lib/supabaseClient';
import type { AvatarMime } from '@/lib/userAvatar';

type BadgeRow = {
  module_id: string;
  preset: string | null;
  mime_type: string | null;
  updated_at: string | null;
};

type ModuleRef = { id: string; slug: string };

export type BadgeWriteResult = { badge: ModuleBadge } | { missing: true } | { notFound: true };
export type BadgeImageResult =
  | { mime: AvatarMime; bytes: Buffer }
  | { missing: true }
  | { notFound: true };

function isMissing(error: unknown): boolean {
  return missingRelation(error);
}

function isInvalidId(error: unknown): boolean {
  return Boolean(error && typeof error === 'object' && 'code' in error && error.code === '22P02');
}

async function moduleById(id: string): Promise<ModuleRef | { missing: true } | { notFound: true }> {
  const { data, error } = await supabaseServer
    .from('learning_modules')
    .select('id, slug')
    .eq('id', id)
    .maybeSingle();
  if (error) {
    if (isInvalidId(error)) return { notFound: true };
    throw error;
  }
  if (!data?.id || !data.slug) return { notFound: true };
  return { id: data.id, slug: data.slug };
}

async function badgeRow(moduleId: string): Promise<BadgeRow | null | { missing: true }> {
  const { data, error } = await supabaseServer
    .from('module_achievement_badges')
    .select('module_id, preset, mime_type, updated_at')
    .eq('module_id', moduleId)
    .maybeSingle();
  if (isMissing(error)) return { missing: true };
  if (error) throw error;
  return (data as BadgeRow | null) ?? null;
}

export async function loadAchievementBadgeRows(
  moduleIds: string[]
): Promise<Map<string, BadgeRow> | { missing: true }> {
  if (moduleIds.length === 0) return new Map();
  const { data, error } = await supabaseServer
    .from('module_achievement_badges')
    .select('module_id, preset, mime_type, updated_at')
    .in('module_id', moduleIds);
  if (isMissing(error)) return { missing: true };
  if (error) throw error;
  return new Map(
    ((data ?? []) as BadgeRow[])
      .filter((row) => typeof row.module_id === 'string')
      .map((row) => [row.module_id, row])
  );
}

export async function saveBadgePreset(moduleId: string, preset: BadgePreset): Promise<BadgeWriteResult> {
  if (!isBadgePreset(preset)) return { notFound: true };
  const course = await moduleById(moduleId);
  if ('missing' in course || 'notFound' in course) return course;

  const stamp = new Date().toISOString();
  const { error } = await supabaseServer.from('module_achievement_badges').upsert(
    { module_id: course.id, preset, updated_at: stamp },
    { onConflict: 'module_id' }
  );
  if (isMissing(error)) return { missing: true };
  if (error) throw error;

  const row = await badgeRow(course.id);
  if (row && 'missing' in row) return row;
  return { badge: badgeForModule(course.slug, row) };
}

export async function saveBadgeImage(moduleId: string, bytes: Uint8Array): Promise<BadgeWriteResult | { error: string }> {
  const inspected = inspectBadgeUpload(bytes);
  if ('error' in inspected) return inspected;

  const course = await moduleById(moduleId);
  if ('missing' in course || 'notFound' in course) return course;
  const existing = await badgeRow(course.id);
  if (existing && 'missing' in existing) return existing;

  const stamp = new Date().toISOString();
  const { error } = await supabaseServer.from('module_achievement_badges').upsert(
    {
      module_id: course.id,
      preset: isBadgePreset(existing?.preset) ? existing.preset : defaultPresetForSlug(course.slug),
      mime_type: inspected.mime,
      image_base64: Buffer.from(bytes).toString('base64'),
      updated_at: stamp,
    },
    { onConflict: 'module_id' }
  );
  if (isMissing(error)) return { missing: true };
  if (error) throw error;
  const row = await badgeRow(course.id);
  if (row && 'missing' in row) return row;
  return { badge: badgeForModule(course.slug, row) };
}

export async function clearBadgeImage(moduleId: string): Promise<BadgeWriteResult> {
  const course = await moduleById(moduleId);
  if ('missing' in course || 'notFound' in course) return course;

  const stamp = new Date().toISOString();
  const { error } = await supabaseServer
    .from('module_achievement_badges')
    .update({ mime_type: null, image_base64: null, updated_at: stamp })
    .eq('module_id', course.id);
  if (isMissing(error)) return { missing: true };
  if (error) throw error;

  const row = await badgeRow(course.id);
  if (row && 'missing' in row) return row;
  return { badge: badgeForModule(course.slug, row) };
}

export async function readBadgeImage(slug: string): Promise<BadgeImageResult> {
  const moduleResult = await supabaseServer
    .from('learning_modules')
    .select('id')
    .eq('slug', slug)
    .maybeSingle();
  if (moduleResult.error) throw moduleResult.error;
  if (!moduleResult.data?.id) return { notFound: true };

  const { data, error } = await supabaseServer
    .from('module_achievement_badges')
    .select('mime_type, image_base64')
    .eq('module_id', moduleResult.data.id)
    .maybeSingle();
  if (isMissing(error)) return { missing: true };
  if (error) throw error;
  if (typeof data?.image_base64 !== 'string' || !data.image_base64) return { notFound: true };

  const bytes = Buffer.from(data.image_base64, 'base64');
  const inspected = inspectBadgeUpload(bytes);
  if ('error' in inspected) return { notFound: true };
  return { mime: inspected.mime, bytes };
}
