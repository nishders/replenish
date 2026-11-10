// Order numbers are stored as plain numbers (42) and shown as NISH-0042.

export const formatOrderNumber = (n: number) => `NISH-${String(n).padStart(4, '0')}`;

export function parseOrderNumber(text: string): number | null {
  const m = /^NISH-(\d{1,12})$/i.exec(text.trim());
  return m ? Number(m[1]) : null;
}

// "15 oct 2026"
export const formatOrderDate = (iso: string, timeZone?: string) =>
  new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone }).format(new Date(iso)).toLowerCase();

// One flavour in an order. The name is saved with the order; slug/image/colour are null
// when the flavour has since been deleted (or is hidden from this visitor).
export type OrderItem = { slug: string | null; name: string; image_path: string | null; colour: string | null; quantity: number };

export type Order = { number: string; createdAt: string; email: string | null; items: OrderItem[] };

export const cansIn = (o: Pick<Order, 'items'>) => o.items.reduce((n, i) => n + i.quantity, 0);
