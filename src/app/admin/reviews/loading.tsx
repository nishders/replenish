import { ReviewsHead } from '@/components/admin/AdminReviews';
import { LoadingTable } from '@/components/admin/parts';

export default function Loading() {
  return (
    <>
      <ReviewsHead meta="loading reviews…" />
      <LoadingTable line="loading reviews…" />
    </>
  );
}
