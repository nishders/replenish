import type { Metadata } from 'next';
import { AuthLayout } from '@/components/auth/AuthLayout';
import { LoginForm, type LoginNotice } from '@/components/auth/LoginForm';
import { LOGIN_THEME } from '@/components/auth/themes';
import { leaveIfLoggedIn, safeReturn } from '@/lib/auth-pages';

export const metadata: Metadata = { title: 'log in — replenish' };

type Props = { searchParams: Promise<{ notice?: string; next?: string }> };

export default async function Login({ searchParams }: Props) {
  const { notice, next } = await searchParams;
  const returnTo = safeReturn(next);
  await leaveIfLoggedIn(returnTo);
  const known = notice === 'confirmed' || notice === 'link-expired' || notice === 'password-changed' ? (notice as LoginNotice) : undefined;
  return (
    <AuthLayout theme={LOGIN_THEME}>
      <LoginForm notice={known} returnTo={returnTo} />
    </AuthLayout>
  );
}
