import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { Denied } from '@/components/admin/Denied';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { checkAdmin } from '@/lib/admin';

export const metadata: Metadata = { title: 'admin — replenish', robots: { index: false, follow: false } };

// Logged out: log in first. Logged in but not an admin: the "not allowed" page.
// (The real protection is the database rules; this only decides what to show.)
export default async function AdminLayout({ children }: { children: ReactNode }) {
  const { supabase, user, isAdmin } = await checkAdmin();
  if (!user) redirect('/login?next=/admin');
  if (!isAdmin) {
    return (
      <div style={{ overflowX: 'clip' }}>
        <SiteHeader />
        <Denied email={user.email ?? 'this account'} />
        <SiteFooter />
      </div>
    );
  }

  const [products, orders, reviews] = await Promise.all([
    supabase.from('products').select('id', { count: 'exact', head: true }),
    supabase.from('orders').select('id', { count: 'exact', head: true }),
    supabase.from('reviews').select('id', { count: 'exact', head: true }),
  ]);
  return (
    <AdminShell email={user.email ?? 'admin'} counts={{ products: products.count ?? 0, orders: orders.count ?? 0, reviews: reviews.count ?? 0 }}>
      {children}
    </AdminShell>
  );
}
