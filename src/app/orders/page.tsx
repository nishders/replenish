import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { OrdersPage } from '@/components/orders/OrdersPage';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { getOrders } from '@/lib/orders-data';
import { getServerSupabase } from '@/lib/supabase-server';

export const metadata: Metadata = { title: 'my orders — replenish' };

// The logged-in person's orders, newest first. The orders security rules mean only their own come back.
export default async function Orders() {
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login?next=/orders');

  const [{ orders, error }, { data: reviews }] = await Promise.all([
    getOrders(supabase),
    supabase.from('reviews').select('rating, products(slug)').eq('user_id', user.id).returns<{ rating: number; products: { slug: string } | null }[]>(),
  ]);
  const myRatings = Object.fromEntries((reviews ?? []).flatMap((r) => (r.products ? [[r.products.slug, r.rating]] : [])));

  return (
    <div style={{ overflowX: 'clip' }}>
      <SiteHeader />
      <OrdersPage orders={orders} failed={error} myRatings={myRatings} />
      <SiteFooter />
    </div>
  );
}
