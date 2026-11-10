import { ProductForm } from '@/components/admin/ProductForm';
import { checkAdmin } from '@/lib/admin';

// Admin · add a flavour. New flavours go to the end of the shop by default.
export default async function NewProduct() {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return null;
  const { data } = await supabase.from('products').select('sort_order').order('sort_order', { ascending: false }).limit(1).maybeSingle();
  return <ProductForm nextSort={(data?.sort_order ?? 0) + 1} />;
}
