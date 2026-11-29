import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/adminAuth';
import { apiError, schemaMissingResponse } from '@/lib/apiError';
import { clearBadgeImage, saveBadgeImage, saveBadgePreset } from '@/lib/moduleBadgeStore';
import { BADGE_SQL_FILE, isBadgePreset } from '@/lib/moduleBadges';
import { rateLimit } from '@/lib/rateLimiter';

const TAG = '[api/admin/modules/badge]';

function badgeResponse(result: { badge: unknown } | { missing: true } | { notFound: true } | { error: string }) {
  if ('error' in result) return NextResponse.json({ error: result.error }, { status: 400 });
  if ('missing' in result) return schemaMissingResponse('Achievement badge', BADGE_SQL_FILE);
  if ('notFound' in result) return NextResponse.json({ error: 'Lesson not found.' }, { status: 404 });
  return NextResponse.json({ badge: result.badge });
}

export async function PUT(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const authCheck = await requireAdmin(request);
  if (authCheck) return authCheck;

  try {
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const preset = body && typeof body === 'object' ? body.preset : null;
    if (!isBadgePreset(preset)) {
      return NextResponse.json({ error: 'Choose a star, bed, or arm badge.' }, { status: 400 });
    }
    return badgeResponse(await saveBadgePreset(id, preset));
  } catch (err) {
    return apiError(err, `${TAG} PUT`);
  }
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const authCheck = await requireAdmin(request);
  if (authCheck) return authCheck;

  try {
    const { id } = await context.params;
    const rl = await rateLimit(`${id}:module-badge`, 'auth');
    if (!rl.success) {
      const retryAfter = rl.reset ? Math.max(1, Math.ceil((rl.reset - Date.now()) / 1000)) : 60;
      return NextResponse.json(
        { error: 'Too many attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(retryAfter) } }
      );
    }

    const form = await request.formData();
    const file = form.get('file');
    if (!(file instanceof File)) return NextResponse.json({ error: 'Choose an image to upload.' }, { status: 400 });
    const bytes = new Uint8Array(await file.arrayBuffer());
    return badgeResponse(await saveBadgeImage(id, bytes));
  } catch (err) {
    return apiError(err, `${TAG} POST`);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const authCheck = await requireAdmin(request);
  if (authCheck) return authCheck;

  try {
    const { id } = await context.params;
    return badgeResponse(await clearBadgeImage(id));
  } catch (err) {
    return apiError(err, `${TAG} DELETE`);
  }
}
