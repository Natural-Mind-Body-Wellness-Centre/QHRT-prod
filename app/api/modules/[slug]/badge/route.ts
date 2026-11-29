import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { requireUser } from '@/lib/adminAuth';
import { apiError } from '@/lib/apiError';
import { readBadgeImage } from '@/lib/moduleBadgeStore';

export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const userResult = await requireUser(request);
  if (userResult instanceof NextResponse) return userResult;
  if (!userResult) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { slug } = await context.params;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      return NextResponse.json({ error: 'Badge not found.' }, { status: 404 });
    }
    const result = await readBadgeImage(slug);
    if ('missing' in result || 'notFound' in result) {
      return NextResponse.json({ error: 'Badge not found.' }, { status: 404 });
    }
    return new NextResponse(new Uint8Array(result.bytes), {
      status: 200,
      headers: {
        'Content-Type': result.mime,
        'Cache-Control': 'private, max-age=86400',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch (err) {
    return apiError(err, '[api/modules/badge] GET');
  }
}
