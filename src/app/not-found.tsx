import type { Metadata } from 'next';
import { NotFoundPage } from '@/components/not-found/NotFoundPage';
import { SiteFooter, SiteHeader } from '@/components/site/SiteChrome';
import s from '@/components/not-found/not-found.module.css';

export const metadata: Metadata = {
  title: 'page not found — replenish',
  robots: { index: false },
};

// Shown for any address that doesn't exist (and anywhere notFound() is called).
// Next.js sends it with a real 404 status, so browsers and search engines know the page doesn't exist.
export default function NotFound() {
  return (
    <div className={s.page}>
      <SiteHeader />
      <NotFoundPage />
      <SiteFooter />
    </div>
  );
}
