import { notFound } from 'next/navigation';
import { AdminOrderDetail } from '@/components/admin/AdminOrders';
import { checkAdmin } from '@/lib/admin';
import { parseOrderNumber } from '@/lib/orders';
import { getOrder } from '@/lib/orders-data';

type Props = { params: Promise<{ number: string }> };

// Admin · one order, read-only.
export default async function AdminOrderPage({ params }: Props) {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return null;
  const n = parseOrderNumber(decodeURIComponent((await params).number));
  const order = n === null ? null : await getOrder(supabase, n);
  if (!order) notFound();
  return <AdminOrderDetail order={order} />;
}
