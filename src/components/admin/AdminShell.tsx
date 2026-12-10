'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { Icon } from '@/components/ds/Icon';
import { Logo } from '@/components/ds/Logo';
import { getBrowserSupabase } from '@/lib/supabase-browser';
import s from './admin.module.css';

const SECTIONS = [
  { href: '/admin', label: 'products', icon: 'shopping-bag', match: (p: string) => p === '/admin' || p.startsWith('/admin/products') },
  { href: '/admin/orders', label: 'orders', icon: 'package', match: (p: string) => p.startsWith('/admin/orders') },
  { href: '/admin/reviews', label: 'reviews', icon: 'star', match: (p: string) => p.startsWith('/admin/reviews') },
] as const;

export type SectionCounts = { products: number; orders: number; reviews: number };

// Admin frame: "admin mode" bar, sidebar (desktop) or logo bar + tabs (phone), then the section's page.
export function AdminShell({ email, counts, children }: { email: string; counts: SectionCounts; children: ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const logOut = async () => {
    await getBrowserSupabase().auth.signOut();
    router.push('/login');
    router.refresh();
  };
  const sections = SECTIONS.map((x) => ({ ...x, current: x.match(path), count: counts[x.label] }));

  return (
    <div className={s.shell}>
      <div role="note" className={s.modeBar} data-vt-top>
        <Icon name="shield" size={16} />
        <span>admin mode. with great power comes zero protein.</span>
      </div>

      <div className={`${s.topBar} ${s.phone}`}>
        <Link href="/admin" aria-label="replenish admin, go to products" className={s.brand} style={{ padding: 0 }}>
          <Logo size={24} />
        </Link>
        <div className={s.topLinks}>
          <Link href="/" className={s.topLink}>
            back to site
          </Link>
          <button type="button" className={s.topLink} onClick={logOut}>
            log out
          </button>
        </div>
      </div>
      <nav aria-label="admin sections" className={`${s.tabs} ${s.phone}`}>
        {sections.map((x) => (
          <Link key={x.href} href={x.href} aria-current={x.current ? 'page' : undefined} className={s.tab}>
            <Icon name={x.icon} size={16} />
            {x.label}
          </Link>
        ))}
      </nav>

      <div className={s.body}>
        <aside className={`${s.side} ${s.desk}`}>
          <Link href="/admin" aria-label="replenish admin, go to products" className={s.brand}>
            <Logo size={30} />
            <span className={s.adminTag}>admin</span>
          </Link>
          <nav aria-label="admin sections" className={s.sideNav}>
            {sections.map((x) => (
              <Link key={x.href} href={x.href} aria-current={x.current ? 'page' : undefined} className={s.navItem}>
                <Icon name={x.icon} size={18} />
                <span className={s.navLabel}>{x.label}</span>
                <span className={s.navCount}>{x.count}</span>
              </Link>
            ))}
          </nav>
          <div className={s.sideFoot}>
            <span className={s.signedIn}>signed in as {email}</span>
            <Link href="/" className={s.sideLink}>
              <Icon name="arrow-left" size={18} />
              <span>back to site</span>
            </Link>
            <button type="button" className={s.sideLink} onClick={logOut}>
              <Icon name="log-out" size={18} />
              <span>log out</span>
            </button>
          </div>
        </aside>
        <main className={s.main}>{children}</main>
      </div>
    </div>
  );
}
