import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { requireUser } from '@/lib/adminAuth';
import { apiError, schemaMissingResponse } from '@/lib/apiError';
import { issueCertificateKey, moduleEarnedAt } from '@/lib/certificates';
import { loadModule, withUserCompletions } from '@/lib/modules';

/** Issues the stored key for a finished module. Used to leave the old module certificate address. */
export async function GET(request: NextRequest, context: { params: Promise<{ slug: string }> }) {
  const userResult = await requireUser(request);
  if (userResult instanceof NextResponse) return userResult;
  if (!userResult) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  try {
    const { slug } = await context.params;
    const result = await loadModule(slug);
    if ('missing' in result) return schemaMissingResponse('Module', 'supabase/010_learning_modules.sql');
    if (!result.module) return NextResponse.json({ error: 'Module not found.' }, { status: 404 });

    const [module] = await withUserCompletions([result.module], userResult.user.id);
    const course = module ?? result.module;
    const earnedAt = moduleEarnedAt(course.lessons);
    if (!earnedAt) return NextResponse.json({ error: 'Certificate not ready.' }, { status: 404 });

    const issued = await issueCertificateKey(userResult.user.id, course.id, earnedAt);
    if ('missing' in issued) return schemaMissingResponse('Certificate', 'supabase/026_module_certificates.sql');

    return NextResponse.json(
      { key: issued.key },
      { headers: { 'cache-control': 'private, no-store, max-age=0' } }
    );
  } catch (err) {
    return apiError(err, '[api/user/certificates/module] GET');
  }
}
