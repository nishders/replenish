import { LoadingTable } from '@/components/admin/parts';
import { ProductsHead } from '@/components/admin/ProductsTable';

export default function Loading() {
  return (
    <>
      <ProductsHead meta="loading flavours…" />
      <LoadingTable line="loading flavours…" />
    </>
  );
}
