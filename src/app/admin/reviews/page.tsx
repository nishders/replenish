import { AdminReviews, ReviewsHead, type AdminReview } from '@/components/admin/AdminReviews';
import { LoadError } from '@/components/admin/parts';
import { checkAdmin } from '@/lib/admin';

type Row = {
  id: number;
  rating: number;
  body: string;
  created_at: string;
  product_id: number;
  products: { slug: string; name: string; image_path: string; colour: string } | null;
};

// Admin · every visitor review. Reviewer emails come from review_emails(), which only answers admins.
export default async function AdminReviewsPage() {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return null;

  const [reviews, emails, products] = await Promise.all([
    supabase.from('reviews').select('id, rating, body, created_at, product_id, products(slug, name, image_path, colour)').order('created_at', { ascending: false }).returns<Row[]>(),
    supabase.rpc('review_emails'),
    supabase.from('products').select('id, name').order('sort_order'),
  ]);
  if (reviews.error || emails.error) {
    console.error('[admin] reviews', reviews.error?.message ?? emails.error?.message);
    return (
      <>
        <ReviewsHead meta="couldn't load reviews" />
        <LoadError what="reviews" />
      </>
    );
  }

  const emailOf = new Map<number, string>((emails.data as { review_id: number; email: string }[]).map((e) => [e.review_id, e.email]));
  const rows: AdminReview[] = reviews.data.map((r) => ({
    id: r.id,
    rating: r.rating,
    body: r.body,
    createdAt: r.created_at,
    email: emailOf.get(r.id) ?? 'unknown',
    flavour: r.products?.name ?? 'deleted flavour',
    flavourId: r.product_id,
    art: r.products ?? {},
  }));
  return <AdminReviews reviews={rows} flavours={products.data ?? []} />;
}
