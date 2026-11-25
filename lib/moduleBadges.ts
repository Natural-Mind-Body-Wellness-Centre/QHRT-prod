import { mimeFromMagicBytes, type AvatarMime } from '@/lib/userAvatar';

export const BADGE_PRESETS = ['star', 'sleep-bed', 'body-arm'] as const;
export type BadgePreset = (typeof BADGE_PRESETS)[number];

export type ModuleBadge = {
  preset: BadgePreset;
  imageUrl: string | null;
  updatedAt: string | null;
};

export const BADGE_MAX_SOURCE_BYTES = 8 * 1024 * 1024;
export const BADGE_MAX_STORED_BYTES = 350_000;
export const BADGE_PIXEL_SIZE = 512;
export const BADGE_SQL_FILE = 'supabase/025_module_achievement_badges.sql';

export const BADGE_PRESET_LABELS: Record<BadgePreset, string> = {
  star: 'Star',
  'sleep-bed': 'Bed',
  'body-arm': 'Arm',
};

type BadgeSource = {
  preset?: string | null;
  mime_type?: string | null;
  updated_at?: string | null;
};

export function isBadgePreset(value: unknown): value is BadgePreset {
  return value === 'star' || value === 'sleep-bed' || value === 'body-arm';
}

export function defaultPresetForSlug(slug: string): BadgePreset {
  if (slug === 'sleep') return 'sleep-bed';
  if (slug === 'body-composition' || slug === 'body-comp') return 'body-arm';
  return 'star';
}

export function badgeForModule(slug: string, row?: BadgeSource | null): ModuleBadge {
  const preset = isBadgePreset(row?.preset) ? row.preset : defaultPresetForSlug(slug);
  const updatedAt = typeof row?.updated_at === 'string' && row.updated_at.trim() ? row.updated_at : null;
  const hasImage = Boolean(row?.mime_type && updatedAt);
  return {
    preset,
    imageUrl: hasImage
      ? `/api/modules/${encodeURIComponent(slug)}/badge?v=${encodeURIComponent(updatedAt ?? '')}`
      : null,
    updatedAt,
  };
}

export function badgeArtKind(badge: Pick<ModuleBadge, 'preset' | 'imageUrl'>): 'custom' | BadgePreset {
  return badge.imageUrl ? 'custom' : badge.preset;
}

export function inspectBadgeUpload(bytes: Uint8Array, size = bytes.length): { mime: AvatarMime } | { error: string } {
  if (size <= 0 || bytes.length === 0) return { error: 'Choose an image to upload.' };
  if (size > BADGE_MAX_STORED_BYTES || bytes.length > BADGE_MAX_STORED_BYTES) {
    return { error: 'That image is too large. Try a smaller image.' };
  }
  const mime = mimeFromMagicBytes(bytes);
  if (!mime) return { error: 'Use a JPEG, PNG, or WebP image.' };
  return { mime };
}
