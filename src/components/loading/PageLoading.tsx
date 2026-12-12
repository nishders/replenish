import authStyles from '@/components/auth/auth.module.css';
import { SiteHeader } from '@/components/site/SiteChrome';
import s from './loading.module.css';

// Placeholder page (real nav bar + a status line + pulsing blocks) shown instantly after a click,
// while the page's server work (checking the login, loading data) finishes.
export function PageLoading({ line, active }: { line: string; active?: string }) {
  return (
    <div style={{ overflowX: 'clip' }}>
      <SiteHeader active={active} />
      <main aria-busy="true" className={s.main}>
        <p role="status" className={s.line}>
          {line}
        </p>
        {[1, 2].map((k) => (
          <div key={k} aria-hidden="true" className={s.card}>
            <span className={s.sk} style={{ width: 'min(320px, 70%)', height: 30 }} />
            <span className={s.sk} style={{ width: '100%', height: 96, borderRadius: 18 }} />
            <span className={s.sk} style={{ width: 'min(200px, 50%)', height: 48, borderRadius: 999, alignSelf: 'flex-end' }} />
          </div>
        ))}
      </main>
    </div>
  );
}

// The log in / sign up form card (same card as the real form) with placeholder fields inside.
export function FormLoading({ line }: { line: string }) {
  return (
    <div aria-busy="true" className={`${authStyles.card} ${s.form}`}>
      <p role="status" className={s.line}>
        {line}
      </p>
      <span aria-hidden="true" className={s.sk} style={{ width: '80%', height: 44 }} />
      <span aria-hidden="true" className={s.sk} style={{ width: '100%', height: 56, borderRadius: 16 }} />
      <span aria-hidden="true" className={s.sk} style={{ width: '100%', height: 56, borderRadius: 16 }} />
      <span aria-hidden="true" className={s.sk} style={{ width: '100%', height: 56, borderRadius: 999 }} />
    </div>
  );
}
