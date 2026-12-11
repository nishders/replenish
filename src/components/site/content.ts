import type { FooterColumn } from '@/components/ds/Footer';
import type { NavItem } from '@/components/ds/NavBar';
import { LINEUP } from '@/components/landing/content';

// Nav + footer copy shared by every page. Links are absolute so they work from any page.
export const SHOP_HREF = '/shop';
export const ABOUT_HREF = '/#about';
export const LOGIN_HREF = '/login';
export const SIGNUP_HREF = '/signup';
export const FORGOT_HREF = '/forgot-password';
export const CART_HREF = '/cart';
export const CHECKOUT_HREF = '/checkout';
export const ORDERS_HREF = '/orders';
export const GITHUB_HREF = 'https://github.com/nishders';

// A flavour's card on the shop page.
export const flavourHref = (slug: string) => `${SHOP_HREF}#${slug}`;

export const NAV_LINKS: NavItem[] = [
  { label: 'shop', id: 'shop', href: SHOP_HREF, quip: "it's all free" },
  { label: 'what is this?', id: 'about', href: ABOUT_HREF, quip: 'good question' },
];

const flavourLinks = LINEUP.map((f) => ({ label: f.name, href: flavourHref(f.flavour) }));
const accountLinks = [
  { label: 'log in', href: LOGIN_HREF },
  { label: 'my orders', href: ORDERS_HREF },
  { label: 'cart', href: CART_HREF },
];
const truthLinks = [
  { label: 'what is this?', href: ABOUT_HREF },
];

const githubLink = { label: 'github', href: GITHUB_HREF };

export const FOOTER_COLUMNS: FooterColumn[] = [
  { title: 'shop', links: flavourLinks },
  { title: 'account', links: accountLinks },
  { title: 'the truth', links: [...truthLinks, githubLink] },
];

// The phone footer has the same links, with "the truth" stacked under "account".
export const PHONE_FOOTER_COLUMNS: FooterColumn[] = [
  { title: 'shop', links: flavourLinks },
  { title: 'account', links: accountLinks },
  { title: 'the truth', links: [...truthLinks, githubLink] },
];

export const CREDIT = 'designed & built by nish';
