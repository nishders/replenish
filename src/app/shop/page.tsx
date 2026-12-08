import type { Metadata } from 'next';
import { ShopPage } from '@/components/shop/ShopPage';
import { getProducts, getRatings, type Product } from '@/lib/supabase';

export const metadata: Metadata = {
  title: 'shop all — replenish',
  description: 'Four flavours of nothing, all free. Everything is free, because nothing is real.',
};

// Re-read products and ratings at most once a minute (posting a review refreshes it straight away).
export const revalidate = 60;

export default async function Shop() {
  let products: Product[] | null = null;
  try {
    products = await getProducts();
  } catch (err) {
    console.error(err);
  }
  const ratings = await getRatings();
  return <ShopPage products={products} ratings={ratings} />;
}
