import { AdminOrders, OrdersHead, type OrderStats } from '@/components/admin/AdminOrders';
import { LoadError } from '@/components/admin/parts';
import { checkAdmin } from '@/lib/admin';
import type { Order } from '@/lib/orders';
import { getOrders } from '@/lib/orders-data';

const WEEK = 7 * 864e5;

function statsFor(orders: Order[], now: number): OrderStats {
  const byName = new Map<string, { name: string; cans: number; art: Order['items'][number] }>();
  for (const i of orders.flatMap((o) => o.items)) {
    const entry = byName.get(i.name) ?? { name: i.name, cans: 0, art: i };
    entry.cans += i.quantity;
    byName.set(i.name, entry);
  }
  const popular = [...byName.values()].sort((a, b) => b.cans - a.cans)[0] ?? null;
  return {
    total: orders.length,
    week: orders.filter((o) => now - Date.parse(o.createdAt) <= WEEK).length,
    popular: popular && { name: popular.name, cans: popular.cans, art: popular.art },
  };
}

// "This week" is measured from the moment the orders were loaded.
async function loadOrders(supabase: Awaited<ReturnType<typeof checkAdmin>>['supabase']) {
  const result = await getOrders(supabase, 1000);
  return { ...result, loadedAt: Date.now() };
}

// Admin · every order on the site (the database only hands all orders to admins).
export default async function AdminOrdersPage() {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return null;
  const { orders, error, loadedAt } = await loadOrders(supabase);
  if (error) {
    return (
      <>
        <OrdersHead meta="couldn't load orders" />
        <LoadError what="orders" />
      </>
    );
  }
  return <AdminOrders orders={orders} stats={statsFor(orders, loadedAt)} now={loadedAt} />;
}
