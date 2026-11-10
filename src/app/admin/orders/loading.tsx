import { OrdersHead } from '@/components/admin/AdminOrders';
import { LoadingTable } from '@/components/admin/parts';

export default function Loading() {
  return (
    <>
      <OrdersHead meta="loading orders…" />
      <LoadingTable line="loading orders…" />
    </>
  );
}
