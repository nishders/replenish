'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useCallback } from 'react';
import type { Product } from '@/lib/supabase';
import { ReviewsPanel } from './ReviewsPanel';

// Opens the reviews panel when the address has ?reviews=<flavour>, e.g. /shop?reviews=vanilla.
export function ReviewsHost({ products }: { products: Product[] }) {
  const slug = useSearchParams().get('reviews');
  const pathname = usePathname();
  const router = useRouter();
  const close = useCallback(() => router.replace(pathname, { scroll: false }), [router, pathname]);
  const product = products.find((p) => p.slug === slug);
  return product ? <ReviewsPanel key={product.id} product={product} onClose={close} /> : null;
}
