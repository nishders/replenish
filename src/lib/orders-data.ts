import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import { formatOrderNumber, type Order } from './orders';

// Loads orders with their items. Which orders come back is decided by the database rules:
// customers get their own, admins get everyone's.

const SELECT = 'order_number, created_at, email, order_items(quantity, product_name, products(slug, image_path, colour, sort_order))';

type Row = {
  order_number: number;
  created_at: string;
  email: string | null;
  order_items: {
    quantity: number;
    product_name: string;
    products: { slug: string; image_path: string; colour: string; sort_order: number } | null;
  }[];
};

const toOrder = (r: Row): Order => ({
  number: formatOrderNumber(r.order_number),
  createdAt: r.created_at,
  email: r.email,
  items: [...r.order_items]
    .sort((a, b) => (a.products?.sort_order ?? 999) - (b.products?.sort_order ?? 999))
    .map((i) => ({
      slug: i.products?.slug ?? null,
      name: i.product_name,
      image_path: i.products?.image_path ?? null,
      colour: i.products?.colour ?? null,
      quantity: i.quantity,
    })),
});

export async function getOrder(supabase: SupabaseClient, orderNumber: number): Promise<Order | null> {
  const { data } = await supabase.from('orders').select(SELECT).eq('order_number', orderNumber).maybeSingle<Row>();
  return data ? toOrder(data) : null;
}

// Newest first. `error` is set when the list couldn't be loaded.
export async function getOrders(supabase: SupabaseClient, limit = 200): Promise<{ orders: Order[]; error: boolean }> {
  const { data, error } = await supabase.from('orders').select(SELECT).order('created_at', { ascending: false }).limit(limit).returns<Row[]>();
  if (error) console.error('[orders]', error.message);
  return { orders: (data ?? []).map(toOrder), error: !!error };
}
