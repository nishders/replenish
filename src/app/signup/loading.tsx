import { AuthLayout } from '@/components/auth/AuthLayout';
import { SIGNUP_THEME } from '@/components/auth/themes';
import { FormLoading } from '@/components/loading/PageLoading';

export default function Loading() {
  return (
    <AuthLayout theme={SIGNUP_THEME}>
      <FormLoading line="checking if you're already in…" />
    </AuthLayout>
  );
}
