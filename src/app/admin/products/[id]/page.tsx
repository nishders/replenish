import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/admin/ProductForm';
import { checkAdmin } from '@/lib/admin';
import { PRODUCT_COLUMNS, type Product } from '@/lib/supabase';

type Props = { params: Promise<{ id: string }> };

// Admin · edit a flavour.
export default async function EditProduct({ params }: Props) {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return null;
  const id = Number((await params).id);
  if (!Number.isInteger(id)) notFound();
  const { data } = await supabase.from('products').select(PRODUCT_COLUMNS).eq('id', id).maybeSingle<Product>();
  if (!data) notFound();
  return <ProductForm product={data} nextSort={data.sort_order} />;
}
