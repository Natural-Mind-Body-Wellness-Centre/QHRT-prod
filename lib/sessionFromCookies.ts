import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { fetchWithoutOpaqueBearer } from '@/lib/supabaseClient';

/** Session user for Server Components that do not have a NextRequest. */
export async function getSessionUserFromCookies(): Promise<{ id: string } | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';
  if (!url || !publishableKey) return null;

  const jar = await cookies();
  const supabase = createServerClient(url, publishableKey, {
    global: { fetch: fetchWithoutOpaqueBearer(publishableKey) },
    cookies: {
      getAll() {
        return jar.getAll();
      },
      setAll() {
        // Server Components cannot write cookies here.
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user?.id ? { id: user.id } : null;
}
