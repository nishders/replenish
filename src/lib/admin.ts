import 'server-only';
import type { SupabaseClient, User } from '@supabase/supabase-js';
import { getServerSupabase } from './supabase-server';

export type AdminCheck = { supabase: SupabaseClient; user: User | null; isAdmin: boolean };

// Who is asking, and are they an admin? This only decides what the page shows —
// the database rules (is_admin() in every policy) are what actually protect the data.
export async function checkAdmin(): Promise<AdminCheck> {
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, isAdmin: false };
  const { data } = await supabase.rpc('is_admin');
  return { supabase, user, isAdmin: data === true };
}
