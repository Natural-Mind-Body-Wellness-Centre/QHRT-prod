import { supabaseServer } from '@/lib/supabaseClient';

/** Insert a default `user` role when this account has none yet. */
export async function ensureDefaultUserRole(userId: string): Promise<string> {
  const { data, error } = await supabaseServer.from('user_roles').select('role').eq('user_id', userId);

  if (error) {
    console.error('[auth] user_roles lookup failed:', error.message, error.code);
  }

  const roles = (data ?? []).map((row) => row.role);
  if (roles.includes('admin')) return 'admin';
  if (roles.includes('user')) return 'user';

  const { error: insertError } = await supabaseServer
    .from('user_roles')
    .insert({ user_id: userId, role: 'user' });

  if (insertError && insertError.code !== '23505') {
    console.error('[auth] user_roles insert failed:', insertError.message, insertError.code);
  }

  return 'user';
}
