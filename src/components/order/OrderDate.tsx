'use client';

import { formatOrderDate } from '@/lib/orders';

// Order dates/times are shown in the visitor's own time zone (the server only knows UTC), so the browser fills them in.
export function OrderDate({ iso }: { iso: string }) {
  return <span suppressHydrationWarning>{formatOrderDate(iso)}</span>;
}

// "14:05"
export function OrderTime({ iso }: { iso: string }) {
  return <span suppressHydrationWarning>{new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' }).format(new Date(iso))}</span>;
}
