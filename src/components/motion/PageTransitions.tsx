'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, ViewTransition } from 'react';
import { useAuth } from '@/lib/useAuth';

// Page transitions ("the slurp" or "the can roll", with a caption), using the browser's View Transitions:
// when the page changes, the browser takes a picture of the old page and shows it on top while the new page
// is put in place underneath, then we animate the old picture out and the new page in.
// The ticker, nav bar and admin bars are named in CSS (motion.css) so they're left out of the picture and stay still.
// Browsers without View Transitions simply change page straight away.

const CAPTIONS = ['moving nothing to a new page', 'please hold, protein not found', 'loading 0g of content', 'shaking well before not serving'];
const E = { in: 'cubic-bezier(.55,0,1,.45)', out: 'cubic-bezier(.22,1,.36,1)', roll: 'cubic-bezier(.45,0,.55,1)' };
const OLD = '::view-transition-old(root)';
const NEW = '::view-transition-new(root)';
const CAN_SRC = '/motion/latte-roll.webp';

type Kind = 'slurp' | 'roll';
const isAdmin = (path: string) => path === '/admin' || path.startsWith('/admin/');

export function PageTransitions() {
  const path = usePathname();
  const fx = useRef<HTMLDivElement>(null);
  const memory = useRef({ from: path, kind: '' as Kind | '', caption: -1 });
  useInAppLinks();

  // React only animates the whole page (the "root") when it's explicitly named; otherwise it skips it.
  useEffect(() => {
    document.documentElement.style.viewTransitionName = 'root';
  }, []);

  // The can picture is only needed for "the can roll", so it loads once the page is idle.
  useEffect(() => {
    const load = () => fx.current?.querySelector('img')?.setAttribute('src', CAN_SRC);
    const idle = typeof requestIdleCallback === 'function'; // older Safari doesn't have it
    const id = idle ? requestIdleCallback(load, { timeout: 4000 }) : window.setTimeout(load, 2000);
    return () => (idle ? cancelIdleCallback(id) : clearTimeout(id));
  }, []);

  // The old page's marker leaving tells us where we came from; the new one arriving starts the animation.
  const onExit = () => {
    memory.current.from = path;
  };
  const onEnter = () => {
    const from = memory.current.from;
    memory.current.from = path;
    const stage = fx.current;
    if (!stage) return;
    return play(stage, isAdmin(from) || isAdmin(path), memory.current);
  };

  return (
    <>
      <ViewTransition key={path} enter="vt-trigger" exit="vt-trigger" default="none" onEnter={onEnter} onExit={onExit}>
        <span className="mo-vt-trigger" aria-hidden="true" />
      </ViewTransition>
      <div className="mo-fx" aria-hidden="true">
        <div className="mo-stage" ref={fx}>
          <div className="mo-wave">
            <svg viewBox="0 0 400 28" preserveAspectRatio="none">
              <path d="M0 14 Q 25 2 50 14 T 100 14 T 150 14 T 200 14 T 250 14 T 300 14 T 350 14 T 400 14 V 28 H 0 Z" fill="#0B7C74" stroke="#0F2422" strokeWidth="2.5" />
            </svg>
          </div>
          <svg className="mo-straw" viewBox="0 0 90 260">
            <path d="M30 260 V 70 L 70 20" fill="none" stroke="#0F2422" strokeWidth="22" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M30 260 V 70 L 70 20" fill="none" stroke="#FFB547" strokeWidth="13" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="14 12" />
          </svg>
          <div className="mo-can">
            {/* eslint-disable-next-line @next/next/no-img-element -- decoration only; src is set when idle */}
            <img alt="" />
          </div>
          <span className="mo-cap" />
        </div>
      </div>
    </>
  );
}

type Memory = { kind: Kind | ''; caption: number };

// Runs once the browser has the old picture and the new page ready. Returns a clean-up for when it's over.
function play(stage: HTMLDivElement, admin: boolean, memory: Memory) {
  // Every real page has a nav bar (or the admin bar). Without one, this is Next.js's empty in-between step
  // (for example just before "log in first" sends someone to the login page): skip it so it doesn't hold things up.
  const bars = document.querySelectorAll('[data-vt-top]');
  if (!bars.length) return;

  const root = document.documentElement;
  const phone = matchMedia('(max-width: 760px)').matches;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // The "stage" is everything below the ticker and nav bar.
  const top = Math.max(0, ...Array.from(bars, (el) => el.getBoundingClientRect().bottom));
  const W = window.innerWidth;
  const H = window.innerHeight - top;
  stage.style.top = `${top}px`;

  const anims: Animation[] = [];
  const onRoot = (pseudo: string, kf: Keyframe[], o: KeyframeAnimationOptions) => anims.push(root.animate(kf, { fill: 'both', ...o, pseudoElement: pseudo }));
  const on = (el: Element | null, kf: Keyframe[], o: KeyframeAnimationOptions) => el && anims.push(el.animate(kf, o));
  const q = (s: string) => stage.querySelector(s);

  const caption = (D: number, still: boolean) => {
    let i = Math.floor(Math.random() * CAPTIONS.length);
    if (i === memory.caption) i = (i + 1) % CAPTIONS.length;
    memory.caption = i;
    const cap = q('.mo-cap');
    if (!cap) return;
    cap.textContent = CAPTIONS[i];
    const base = phone ? 'translateX(-50%) ' : '';
    const y = (px: number) => (still ? base : `${base}translateY(${px}px)`) || 'none';
    on(cap, [{ opacity: 0, transform: y(6) }, { opacity: 1, transform: y(0), offset: still ? 0.2 : 0.15 }, { opacity: 1, transform: y(0), offset: 0.8 }, { opacity: 0, transform: y(0) }], { duration: D });
  };

  let D: number;
  let kind: string;
  if (admin || reduced) {
    // Admin, and anyone who asked for less motion: a plain quick fade. Nothing moves.
    kind = 'fade';
    D = admin ? 150 : 180;
    onRoot(NEW, [{ opacity: 0 }, { opacity: 1 }], { duration: D, easing: 'ease-out' });
    if (!admin) caption(D + 220, true);
  } else {
    const k: Kind = memory.kind === 'slurp' ? 'roll' : memory.kind === 'roll' ? 'slurp' : Math.random() < 0.5 ? 'slurp' : 'roll';
    memory.kind = kind = k;
    if (k === 'slurp') {
      // The old page drains away under a liquid edge, then the new page fills back up.
      D = 480;
      onRoot(OLD, [{ clipPath: `inset(${top}px 0 0 0)` }, { clipPath: 'inset(100% 0 0 0)' }], { duration: 220, easing: E.in });
      onRoot(NEW, [{ clipPath: 'inset(100% 0 0 0)' }, { clipPath: 'inset(100% 0 0 0)', offset: 0.54, easing: E.out }, { clipPath: `inset(${top}px 0 0 0)` }], { duration: D });
      on(q('.mo-wave'), [{ opacity: 1, transform: 'translateY(-14px)', easing: E.in }, { opacity: 1, transform: `translateY(${H - 14}px)`, offset: 0.46 }, { opacity: 1, transform: `translateY(${H - 14}px)`, offset: 0.54, easing: E.out }, { opacity: 1, transform: 'translateY(-14px)' }], { duration: D });
      if (!phone) on(q('.mo-straw'), [{ transform: 'translateY(105%)', easing: E.out }, { transform: 'translateY(0)', offset: 0.2 }, { transform: 'translateY(0)', offset: 0.45, easing: E.in }, { transform: 'translateY(105%)', offset: 0.62 }, { transform: 'translateY(105%)' }], { duration: D });
    } else {
      // A can rolls across like a paint roller, revealing the new page behind its centre line.
      D = 450;
      const h = Math.round(H * (phone ? 0.62 : 0.92));
      const w = Math.round(h * 0.4);
      const can = q('.mo-can') as HTMLElement | null;
      if (can) Object.assign(can.style, { width: `${w}px`, height: `${h}px`, top: `${Math.round((H - h) / 2)}px` });
      onRoot(NEW, [{ clipPath: `inset(0 ${W + w / 2}px 0 0)` }, { clipPath: `inset(0 ${-(24 + w / 2)}px 0 0)` }], { duration: D, easing: E.roll });
      on(can, [{ transform: `translateX(${-w}px)` }, { transform: `translateX(${W + 24}px)` }], { duration: D, easing: E.roll });
      if (!phone) on(q('.mo-can img'), [{ transform: 'rotate(-7deg) scaleX(.9)' }, { transform: 'rotate(5deg) scaleX(1.05)' }, { transform: 'rotate(-5deg) scaleX(.95)' }, { transform: 'rotate(7deg) scaleX(1)' }], { duration: D });
    }
    caption(D, false);
  }

  root.dataset.vt = kind;
  const timer = window.setTimeout(() => delete root.dataset.vt, D + 50);
  return () => {
    clearTimeout(timer);
    delete root.dataset.vt;
  };
}

// Members-only pages send logged-out visitors to log in (the server enforces this). Knowing that here skips a step:
// otherwise the page's loading screen would animate in, then a second animation would follow to the login page.
// Returns the page to come back to after logging in (same as the server's choice), or null if anyone can visit.
function loginReturn(path: string) {
  if (path === '/checkout') return '/cart';
  if (path === '/orders' || path.startsWith('/order/')) return path;
  if (path === '/admin' || path.startsWith('/admin/')) return '/admin';
  return null;
}

// Plain links (nav bar, footer, buttons) normally reload the whole page, which can't animate.
// This sends clicks on links within the site through the app's router instead, so the page changes in place.
function useInAppLinks() {
  const router = useRouter();
  const { user, ready } = useAuth();
  const loggedOut = useRef(false);
  useEffect(() => {
    loggedOut.current = ready && !user;
  }, [user, ready]);
  useEffect(() => {
    const inApp = (e: Event) => {
      const a = (e.target as Element | null)?.closest?.('a[href]');
      if (!(a instanceof HTMLAnchorElement) || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null;
      const url = new URL(a.href, location.href);
      // Leave alone: other sites, email links, the sign-in link handler, and jumps within the same page.
      if (url.origin !== location.origin || url.pathname.startsWith('/auth/')) return null;
      if (url.pathname === location.pathname && url.search === location.search && url.hash) return null;
      return url.pathname + url.search + url.hash;
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const href = inApp(e);
      if (!href) return;
      e.preventDefault();
      const back = loggedOut.current ? loginReturn(new URL(href, location.href).pathname) : null;
      router.push(back ? `/login?next=${back}` : href);
    };
    // Start fetching a page as soon as someone points at (or touches) its link.
    const warmed = new Set<string>();
    const warm = (e: Event) => {
      const href = inApp(e);
      if (!href || warmed.has(href)) return;
      warmed.add(href);
      router.prefetch(href);
    };
    document.addEventListener('click', onClick);
    document.addEventListener('pointerover', warm, { passive: true });
    document.addEventListener('touchstart', warm, { passive: true });
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('pointerover', warm);
      document.removeEventListener('touchstart', warm);
    };
  }, [router]);
}
