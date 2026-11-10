import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { OrderView } from '@/components/order/OrderView';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import { parseOrderNumber } from '@/lib/orders';
import { getOrder } from '@/lib/orders-data';
import { getServerSupabase } from '@/lib/supabase-server';

export const metadata: Metadata = { title: 'order placed — replenish' };

type Props = { params: Promise<{ number: string }> };

// Shows one order. The orders security rules mean someone else's order simply isn't returned, so it shows "not found".
export default async function OrderPage({ params }: Props) {
  const { number } = await params;
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/login?next=/order/${encodeURIComponent(number)}`);

  const n = parseOrderNumber(decodeURIComponent(number));
  const order = n === null ? null : await getOrder(supabase, n);

  return (
    <div style={{ overflowX: 'clip' }}>
      <SiteHeader />
      <OrderView order={order} email={user.email ?? 'you'} />
      <SiteFooter />
    </div>
  );
}
