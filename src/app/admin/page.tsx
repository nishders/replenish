import { LoadError } from '@/components/admin/parts';
import { ProductsHead, ProductsTable } from '@/components/admin/ProductsTable';
import { checkAdmin } from '@/lib/admin';
import { PRODUCT_COLUMNS, type Product } from '@/lib/supabase';

type Props = { searchParams: Promise<{ saved?: string }> };

// Admin · products: every flavour (hidden ones included — only admins get those from the database).
export default async function AdminProducts({ searchParams }: Props) {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return null;

  const [products, items] = await Promise.all([
    supabase.from('products').select(PRODUCT_COLUMNS).order('sort_order').order('name').returns<Product[]>(),
    supabase.from('order_items').select('product_id, order_id'),
  ]);
  if (products.error) {
    console.error('[admin] products', products.error.message);
    return (
      <>
        <ProductsHead meta="couldn't load flavours" />
        <LoadError what="flavours" />
      </>
    );
  }

  // How many different orders each flavour appears in (for the delete warning).
  const ordersPer = new Map<number, Set<string>>();
  for (const i of items.data ?? []) {
    if (i.product_id == null) continue;
    if (!ordersPer.has(i.product_id)) ordersPer.set(i.product_id, new Set());
    ordersPer.get(i.product_id)!.add(i.order_id);
  }
  const orderCounts = Object.fromEntries([...ordersPer].map(([id, set]) => [id, set.size]));

  const { saved } = await searchParams;
  return <ProductsTable products={products.data} orderCounts={orderCounts} savedId={Number(saved) || undefined} />;
}
