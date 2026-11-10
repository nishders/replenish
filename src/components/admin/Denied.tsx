'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ds/Button';
import { IconButton } from '@/components/ds/IconButton';
import { SHOP_HREF } from '@/components/site/content';
import s from './admin.module.css';

// Shown to logged-in visitors who aren't admins: public site chrome, no admin UI at all.
export function Denied({ email }: { email: string }) {
  const router = useRouter();
  return (
    <main className={s.denied}>
      <span className={s.desk}>
        <IconButton icon="lock" label="locked" size={120} rattle quip="locked. with nothing inside." />
      </span>
      <span className={s.phone}>
        <IconButton icon="lock" label="locked" size={104} rattle quip="locked. with nothing inside." />
      </span>
      <h1 className={s.deniedTitle}>this area is for nish only.</h1>
      <p className={s.deniedAside}>nothing to see here (literally).</p>
      <p className={s.deniedNote}>you&apos;re logged in as {email}, which isn&apos;t an admin account.</p>
      <Button size="lg" arrow onClick={() => router.push(SHOP_HREF)} style={{ marginTop: 8 }}>
        back to shop
      </Button>
    </main>
  );
}
