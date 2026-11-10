'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ds/Button';
import { Icon } from '@/components/ds/Icon';
import { OrderDate, OrderTime } from '@/components/order/OrderDate';
import { FlavourArt, type ArtSource } from '@/components/product/FlavourArt';
import { cansIn, type Order } from '@/lib/orders';
import { plural } from './parts';
import s from './admin.module.css';

const cx = (...k: (string | false | undefined)[]) => k.filter(Boolean).join(' ');
const PAGE = 10;
const RANGES = { all: 'any date', '7': 'last 7 days', '30': 'last 30 days' } as const;
type Range = keyof typeof RANGES;
const DAY = 864e5;

export type OrderStats = { total: number; week: number; popular: { name: string; cans: number; art: ArtSource } | null };

const itemsLine = (o: Order) => `${plural(cansIn(o), 'can')} · ${plural(o.items.length, 'flavour')}`;
const asCutout = (a: ArtSource): ArtSource => ({ ...a, slug: null }); // admin shows pack cut-outs, not shop photos

export function OrdersHead({ meta }: { meta: string }) {
  return (
    <div className={s.head}>
      <div className={s.headCopy}>
        <h1 className={s.h1}>orders. lots of nothing, shipped.</h1>
        <p className={s.meta}>{meta}</p>
      </div>
    </div>
  );
}

function Stats({ stats }: { stats: OrderStats }) {
  return (
    <dl className={s.stats}>
      <div className={s.stat}>
        <dt className={s.statLabel}>total orders</dt>
        <dd className={s.statValue}>{stats.total}</dd>
        <span className={s.statNote}>all time</span>
      </div>
      <div className={s.stat}>
        <dt className={s.statLabel}>orders this week</dt>
        <dd className={s.statValue}>{stats.week}</dd>
        <span className={s.statNote}>last 7 days</span>
      </div>
      <div className={s.stat}>
        <dt className={s.statLabel}>most &quot;popular&quot; flavour</dt>
        <dd className={s.popular}>
          {stats.popular ? (
            <>
              <FlavourArt art={asCutout(stats.popular.art)} alt="" sizes="40px" className={s.popularArt} />
              {stats.popular.name}
            </>
          ) : (
            'none yet'
          )}
        </dd>
        <span className={s.statNote}>{stats.popular ? `${stats.popular.cans} cans of nothing ordered` : 'no orders yet'}</span>
      </div>
    </dl>
  );
}

// All orders across the site, newest first. Search and date filter run in the browser.
export function AdminOrders({ orders, stats, now }: { orders: Order[]; stats: OrderStats; now: number }) {
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [range, setRange] = useState<Range>('all');
  const [showAll, setShowAll] = useState(false);

  const q = query.trim().toLowerCase();
  const matches = orders.filter(
    (o) =>
      (!q || o.number.toLowerCase().includes(q) || (o.email ?? '').toLowerCase().includes(q)) &&
      (range === 'all' || now - Date.parse(o.createdAt) <= Number(range) * DAY),
  );
  const shown = showAll ? matches : matches.slice(0, PAGE);
  const filtered = !!q || range !== 'all';
  const open = (o: Order) => router.push(`/admin/orders/${o.number}`);
  const clear = () => (setQuery(''), setRange('all'), setShowAll(false));

  return (
    <>
      <OrdersHead meta={`${plural(orders.length, 'order')} across the site · newest first`} />
      <Stats stats={stats} />
      <div className={s.filters}>
        <div className={s.field} style={{ flex: 1, maxWidth: 440 }}>
          <label htmlFor="order-search" className={s.fieldLabel}>
            search
          </label>
          <div className={s.inputWrap}>
            <span className={s.inputIcon} style={{ left: 16 }}>
              <Icon name="search" size={18} />
            </span>
            <input
              id="order-search"
              type="search"
              value={query}
              placeholder="order number or email"
              onChange={(e) => (setQuery(e.target.value), setShowAll(false))}
              className={s.input}
            />
          </div>
        </div>
        <div className={s.field} style={{ width: 200 }}>
          <label htmlFor="order-range" className={s.fieldLabel}>
            date
          </label>
          <div className={s.inputWrap}>
            <select id="order-range" value={range} onChange={(e) => (setRange(e.target.value as Range), setShowAll(false))} className={s.select}>
              {Object.entries(RANGES).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
            <span className={s.inputIcon} style={{ right: 14 }}>
              <Icon name="chevron-down" size={18} />
            </span>
          </div>
        </div>
        <span role="status" className={s.count}>
          {filtered ? `${matches.length} of ${orders.length} orders` : `showing all ${orders.length}`}
        </span>
      </div>

      {matches.length === 0 ? (
        <div className={s.empty}>
          <Icon name="search" size={48} />
          <h2 className={s.emptyTitle}>nothing found. which, for us, is the product.</h2>
          <p className={s.emptyBody}>
            {q
              ? `no orders match "${query.trim()}"${range !== 'all' ? ` in the ${RANGES[range]}` : ''}. search works on order numbers and emails.`
              : orders.length
                ? `no orders in the ${RANGES[range]}.`
                : 'no orders yet. when someone orders nothing, it shows up here.'}
          </p>
          {filtered && (
            <Button variant="outline" icon="x" onClick={clear} style={{ marginTop: 6 }}>
              clear search
            </Button>
          )}
        </div>
      ) : (
        <div role="table" aria-label="orders" className={s.table}>
          <div role="row" className={cx(s.headRow, s.orders)}>
            <span role="columnheader">order</span>
            <span role="columnheader">date</span>
            <span role="columnheader">customer</span>
            <span role="columnheader">items</span>
            <span role="columnheader">total</span>
            <span />
          </div>
          {shown.map((o) => (
            <div key={o.number} role="row" className={cx(s.row, s.orders, s.orderRow)} onClick={() => open(o)}>
              <span role="cell">
                <button type="button" className={s.orderLink} aria-label={`open order ${o.number}`} onClick={(e) => (e.stopPropagation(), open(o))}>
                  {o.number}
                </button>
              </span>
              <span role="cell" className={s.when}>
                <OrderDate iso={o.createdAt} /> <span className={s.whenTime}>· <OrderTime iso={o.createdAt} /></span>
              </span>
              <span role="cell" className={s.email}>
                {o.email ?? 'unknown'}
              </span>
              <span role="cell" className={s.itemsCell}>
                <span aria-hidden="true" className={s.thumbs}>
                  {o.items.map((i) => (
                    <FlavourArt key={i.name} art={asCutout(i)} alt="" sizes="30px" className={s.thumb} />
                  ))}
                </span>
                {itemsLine(o)}
              </span>
              <span role="cell" className={s.free}>
                free
              </span>
              <span aria-hidden="true" className={s.chev}>
                <Icon name="chevron-down" size={18} />
              </span>
            </div>
          ))}
          {shown.length < matches.length && (
            <div className={s.more}>
              <span>
                showing {shown.length} of {matches.length}
              </span>
              <Button variant="outline" size="sm" onClick={() => setShowAll(true)}>
                show all
              </Button>
            </div>
          )}
        </div>
      )}
    </>
  );
}

// One order, read-only.
export function AdminOrderDetail({ order }: { order: Order }) {
  const router = useRouter();
  return (
    <>
      <div className={s.backHead}>
        <Button variant="text" size="sm" icon="arrow-left" onClick={() => router.push('/admin/orders')}>
          all orders
        </Button>
        <h1 className={s.h1Mono}>order #{order.number}</h1>
      </div>
      <dl className={cx(s.stats, s.stats4)}>
        <div className={s.stat}>
          <dt className={s.statLabel}>placed</dt>
          <dd className={s.detailValue}>
            <OrderDate iso={order.createdAt} /> · <OrderTime iso={order.createdAt} />
          </dd>
        </div>
        <div className={s.stat}>
          <dt className={s.statLabel}>customer</dt>
          <dd className={s.detailEmail}>{order.email ?? 'unknown'}</dd>
        </div>
        <div className={s.stat}>
          <dt className={s.statLabel}>items</dt>
          <dd className={s.detailValue}>{itemsLine(order)}</dd>
        </div>
        <div className={s.stat}>
          <dt className={s.statLabel}>total</dt>
          <dd className={s.detailFree}>free</dd>
        </div>
      </dl>
      <div role="table" aria-label="items in this order" className={s.table} style={{ marginBottom: 16 }}>
        <div role="row" className={cx(s.headRow, s.items)}>
          <span role="columnheader">pack</span>
          <span role="columnheader">flavour</span>
          <span role="columnheader" className={s.right}>
            quantity
          </span>
        </div>
        {order.items.map((i) => (
          <div key={i.name} role="row" className={cx(s.row, s.items)}>
            <span role="cell">
              <FlavourArt art={asCutout(i)} alt={`${i.name} can`} sizes="72px" className={s.itemArt} />
            </span>
            <span role="cell" className={s.itemName}>
              {i.name}
            </span>
            <span role="cell" className={s.itemQty}>
              × {i.quantity}
            </span>
          </div>
        ))}
      </div>
      <p className={s.readOnly}>
        <Icon name="lock" size={14} />
        read-only. orders can&apos;t be changed from here.
      </p>
    </>
  );
}
