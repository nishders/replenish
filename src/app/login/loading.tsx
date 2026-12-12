import { AuthLayout } from '@/components/auth/AuthLayout';
import { LOGIN_THEME } from '@/components/auth/themes';
import { FormLoading } from '@/components/loading/PageLoading';

export default function Loading() {
  return (
    <AuthLayout theme={LOGIN_THEME}>
      <FormLoading line="checking if you're already in…" />
    </AuthLayout>
  );
}
