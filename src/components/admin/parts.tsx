'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ds/Button';
import { Icon } from '@/components/ds/Icon';
import { Message } from '@/components/ds/Message';
import s from './admin.module.css';

// Small dark toast in the corner (bottom of the screen on phones). Returns [element, show].
export function useToast(): [ReactNode, (msg: string) => void] {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const show = useCallback((m: string) => {
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  const el = msg ? (
    <div key={msg} role="status" aria-live="polite" className={s.toast}>
      {msg}
    </div>
  ) : null;
  return [el, show];
}

// Red confirmation dialog (a bottom sheet on phones). Escape or clicking outside cancels.
export function DangerDialog({
  title,
  body,
  children,
  actions,
  onCancel,
}: {
  title: string;
  body: ReactNode;
  children?: ReactNode;
  actions: ReactNode;
  onCancel: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCancel();
    document.addEventListener('keydown', onKey);
    box.current?.querySelector<HTMLElement>('button')?.focus();
    return () => document.removeEventListener('keydown', onKey);
  }, [onCancel]);
  return (
    <div className={s.overlay} onClick={onCancel}>
      <div ref={box} role="alertdialog" aria-modal="true" aria-labelledby="danger-title" className={s.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={s.dialogHead}>
          <span className={s.dangerDot}>
            <Icon name="trash-2" size={22} />
          </span>
          <div className={s.dialogCopy}>
            <h2 id="danger-title" className={s.dialogTitle}>
              {title}
            </h2>
            <p className={s.dialogBody}>{body}</p>
          </div>
        </div>
        {children}
        <div className={s.dialogActions}>{actions}</div>
      </div>
    </div>
  );
}

// Pulsing placeholder rows while a section loads.
export function LoadingTable({ line }: { line: string }) {
  return (
    <div aria-busy="true" className={s.loading}>
      <p role="status" className={s.loadingLine}>
        {line}
      </p>
      {[1, 2, 3, 4, 5].map((k) => (
        <div key={k} aria-hidden="true" className={s.skRow}>
          <span className={s.sk} style={{ width: 56, height: 56, borderRadius: 14 }} />
          <span className={s.sk} style={{ height: 18 }} />
          <span className={s.sk} style={{ width: '80%' }} />
          <span className={s.sk} />
          <span className={s.sk} style={{ width: 80, height: 28, borderRadius: 999 }} />
          <span className={s.sk} style={{ height: 38, borderRadius: 999 }} />
        </div>
      ))}
    </div>
  );
}

// "Something went wrong" with one way out: reload this section.
export function LoadError({ what }: { what: string }) {
  const router = useRouter();
  return (
    <div className={s.error}>
      <div className={s.errorMsg}>
        <Message tone="error" title="something went wrong loading this. try again?">
          the {what} didn&apos;t load. nothing has been changed or lost.
        </Message>
      </div>
      <Button icon="arrow-right" onClick={() => router.refresh()}>
        try again
      </Button>
    </div>
  );
}

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
