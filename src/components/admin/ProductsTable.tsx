'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { deleteProduct, setProductLive } from '@/app/admin/actions';
import { Button } from '@/components/ds/Button';
import { Icon } from '@/components/ds/Icon';
import { Message } from '@/components/ds/Message';
import { FlavourArt } from '@/components/product/FlavourArt';
import type { Product } from '@/lib/supabase';
import { DangerDialog, plural, useToast } from './parts';
import s from './admin.module.css';

const cx = (...k: (string | false | undefined)[]) => k.filter(Boolean).join(' ');

export function ProductsHead({ meta, onAdd }: { meta: string; onAdd?: () => void }) {
  return (
    <div className={s.head}>
      <div className={s.headCopy}>
        <h1 className={s.h1}>flavours, such as they are.</h1>
        <p className={s.meta}>{meta}</p>
      </div>
      {onAdd && (
        <Button icon="plus" onClick={onAdd}>
          add flavour
        </Button>
      )}
    </div>
  );
}

function Status({ live }: { live: boolean }) {
  return live ? (
    <span className={cx(s.status, s.live)}>
      <span aria-hidden="true" className={s.liveDot} />
      live
    </span>
  ) : (
    <span className={cx(s.status, s.hidden)}>
      <Icon name="eye-off" size={14} />
      hidden
    </span>
  );
}

// Delete confirmation. If the flavour is in past orders it says so and offers hiding instead.
function DeleteDialog({ product, inOrders, busy, onHide, onDelete, onCancel }: {
  product: Product;
  inOrders: number;
  busy: boolean;
  onHide: () => void;
  onDelete: () => void;
  onCancel: () => void;
}) {
  return (
    <DangerDialog
      title={`delete ${product.name}? this can't be undone.`}
      body="it comes out of the shop straight away, and its name, description, colour and pack image are deleted."
      onCancel={onCancel}
      actions={
        <>
          {inOrders > 0 && product.is_live && (
            <Button variant="secondary" icon="eye-off" onClick={onHide} disabled={busy}>
              hide instead
            </Button>
          )}
          <span className={s.grow} />
          <Button variant="outline" onClick={onCancel} disabled={busy}>
            cancel
          </Button>
          <button type="button" className={s.dangerSolid} onClick={onDelete} disabled={busy}>
            <Icon name="trash-2" size={18} />
            delete
          </button>
        </>
      }
    >
      {inOrders > 0 && (
        <Message tone="warning" title={`${product.name} is in ${plural(inOrders, 'past order')}.`}>
          {product.is_live
            ? "those orders will keep its name, but you won't be able to edit or restore it. hiding takes it out of the shop and keeps everything."
            : "it's already hidden from the shop, which keeps those orders intact. leaving it hidden is the safer choice."}
        </Message>
      )}
    </DangerDialog>
  );
}

export function ProductsTable({ products, orderCounts, savedId }: { products: Product[]; orderCounts: Record<number, number>; savedId?: number }) {
  const router = useRouter();
  const [toast, showToast] = useToast();
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [busy, startTransition] = useTransition();

  useEffect(() => {
    if (savedId) showToast('saved. still 0g protein.');
  }, [savedId, showToast]);

  const live = products.filter((p) => p.is_live).length;
  const meta = products.length
    ? `${plural(products.length, 'flavour')} · ${live} live · ${products.length - live} hidden · sorted by sort order`
    : '0 flavours';
  const add = () => router.push('/admin/products/new');

  const toggle = (p: Product) =>
    startTransition(async () => {
      const r = await setProductLive(p.id, !p.is_live);
      showToast(r.ok ? (p.is_live ? `${p.name} is now hidden from the shop.` : `${p.name} is back in the shop.`) : r.message);
      setDeleting(null);
      router.refresh();
    });

  const remove = (p: Product) =>
    startTransition(async () => {
      const r = await deleteProduct(p.id);
      showToast(r.ok ? `${p.name} deleted.` : r.message);
      setDeleting(null);
      router.refresh();
    });

  return (
    <>
      <ProductsHead meta={meta} onAdd={add} />
      {products.length === 0 ? (
        <div className={s.empty}>
          <Icon name="package" size={56} />
          <h2 className={s.emptyTitle}>no flavours. which is honestly on brand.</h2>
          <p className={s.emptyBody}>add one and it&apos;ll appear in the shop straight away.</p>
          <Button icon="plus" onClick={add} style={{ marginTop: 6 }}>
            add flavour
          </Button>
        </div>
      ) : (
        <div role="table" aria-label="flavours" className={s.table}>
          <div role="row" className={cx(s.headRow, s.products)}>
            <span role="columnheader">pack</span>
            <span role="columnheader">name</span>
            <span role="columnheader">description</span>
            <span role="columnheader">colour</span>
            <span role="columnheader">sort</span>
            <span role="columnheader">status</span>
            <span role="columnheader" className={s.right}>
              actions
            </span>
          </div>
          {products.map((p) => (
            <div key={p.id} role="row" className={cx(s.row, s.products, !p.is_live && s.hiddenRow)}>
              <span role="cell">
                {p.image_path ? (
                  <FlavourArt art={{ ...p, slug: null }} alt={`${p.name} can`} sizes="56px" className={s.pack} />
                ) : (
                  <span className={s.noImage}>no image</span>
                )}
              </span>
              <span role="cell" className={s.nameCell}>
                <span className={s.name}>{p.name}</span>
                {p.id === savedId && <span className={s.justSaved}>just saved</span>}
              </span>
              <span role="cell" className={s.desc}>
                {p.description}
              </span>
              <span role="cell" className={s.colourCell}>
                <span aria-hidden="true" className={s.swatch} style={{ background: p.colour }} />
                {p.colour.toUpperCase()}
              </span>
              <span role="cell" className={cx(s.mono, s.sortCell)}>
                <span className={s.phone}>sort </span>
                {p.sort_order}
              </span>
              <span role="cell">
                <Status live={p.is_live} />
              </span>
              <span role="cell" className={s.actions}>
                <Button variant="outline" size="sm" onClick={() => router.push(`/admin/products/${p.id}`)} aria-label={`edit ${p.name}`}>
                  edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  icon={p.is_live ? 'eye-off' : 'eye'}
                  disabled={busy}
                  onClick={() => toggle(p)}
                  aria-label={p.is_live ? `hide ${p.name} from the shop` : `show ${p.name} in the shop`}
                >
                  {p.is_live ? 'hide' : 'show'}
                </Button>
                <button type="button" className={s.danger} onClick={() => setDeleting(p)} aria-label={`delete ${p.name}`}>
                  <Icon name="trash-2" size={16} />
                  delete
                </button>
              </span>
            </div>
          ))}
        </div>
      )}
      {deleting && (
        <DeleteDialog
          product={deleting}
          inOrders={orderCounts[deleting.id] ?? 0}
          busy={busy}
          onHide={() => toggle(deleting)}
          onDelete={() => remove(deleting)}
          onCancel={() => setDeleting(null)}
        />
      )}
      {toast}
    </>
  );
}
