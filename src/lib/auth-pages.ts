import { redirect } from 'next/navigation';
import { getServerSupabase } from './supabase-server';

// Only allow return addresses on this site (e.g. "/cart"), never another website.
export const safeReturn = (next?: string) => (next?.startsWith('/') && !next.startsWith('//') ? next : '/');

// The log in and sign up pages are pointless for someone already logged in (the footer links to them on every
// page), so send them straight on to where they were heading: the page they came from, or the home page.
export async function leaveIfLoggedIn(returnTo: string) {
  const supabase = await getServerSupabase();
  const { data } = await supabase.auth.getUser();
  if (data.user) redirect(returnTo);
}
