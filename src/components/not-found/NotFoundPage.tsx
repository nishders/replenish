'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ds/Button';
import { Ticker } from '@/components/ds/Ticker';
import { SHOP_HREF } from '@/components/site/content';
import s from './not-found.module.css';

const JOKES = ['page not found', 'protein not found', 'drink not found', 'still nothing', 'very on brand'];

// "4 · magnifying glass · 4": a cream lens with a teal "?" stands in for the 0, its apricot handle tucked behind the right 4.
function Lockup() {
  return (
    <div className={s.lockup} role="img" aria-label="404, with a magnifying glass in place of the 0, finding nothing">
      <span className={s.digit} aria-hidden="true">
        4
      </span>
      <svg className={s.lens} aria-hidden="true" viewBox="-70 -70 140 140">
        <g transform="rotate(-45)">
          <rect x="-10" y="58" width="20" height="48" rx="10" fill="#FFB547" stroke="#0F2422" strokeWidth="5" />
          <rect x="-10" y="56" width="20" height="14" rx="3" fill="#0F2422" />
        </g>
        <circle cx="0" cy="0" r="60" fill="#FFFAF3" stroke="#0F2422" strokeWidth="10" />
        <path d="M -34 -24 A 42 42 0 0 1 -6 -42" fill="none" stroke="#5FBFB4" strokeWidth="7" strokeLinecap="round" />
        <text x="0" y="24" textAnchor="middle" fontFamily="var(--font-hand)" fontSize="72" fill="#0B7C74">
          ?
        </text>
      </svg>
      <span className={s.digit} aria-hidden="true">
        4
      </span>
    </div>
  );
}

// The middle of the 404 page; app/not-found.tsx wraps it in the usual header and footer.
export function NotFoundPage() {
  const router = useRouter();
  return (
    <>
      <main className={s.main}>
        <figure className={s.figure}>
          <Lockup />
        </figure>
        <div className={s.copy}>
          <span className={s.tag}>error 404 · page not found</span>
          <h1 className={s.h1}>this page contains nothing. even less than usual.</h1>
          <p className={s.line}>the page you&apos;re looking for doesn&apos;t exist. very on brand.</p>
          <div className={s.buttons}>
            <Button size="lg" arrow magnetic quip="back to the start of nothing" onClick={() => router.push('/')}>
              go home
            </Button>
            <Button size="lg" variant="outline" quip="it's all free. it's all nothing." onClick={() => router.push(SHOP_HREF)}>
              go to shop
            </Button>
          </div>
          <p className={s.aside}>we looked everywhere. twice.</p>
        </div>
      </main>
      <div className={s.jokes}>
        <Ticker tone="accent" items={JOKES} speed={30} />
      </div>
    </>
  );
}
