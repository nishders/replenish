'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { removeReview } from '@/app/admin/actions';
import { Button } from '@/components/ds/Button';
import { Icon } from '@/components/ds/Icon';
import { OrderDate } from '@/components/order/OrderDate';
import { FlavourArt, type ArtSource } from '@/components/product/FlavourArt';
import { DangerDialog, plural, useToast } from './parts';
import s from './admin.module.css';

const cx = (...k: (string | false | undefined)[]) => k.filter(Boolean).join(' ');

export type AdminReview = { id: number; rating: number; body: string; createdAt: string; email: string; flavour: string; flavourId: number; art: ArtSource };

export function ReviewsHead({ meta }: { meta: string }) {
  return (
    <div className={s.head}>
      <div className={s.headCopy}>
        <h1 className={s.h1}>reviews. strong opinions about nothing.</h1>
        <p className={s.meta}>{meta}</p>
      </div>
    </div>
  );
}

function StarCell({ n }: { n: number }) {
  return (
    <span role="cell" aria-label={`${n} out of 5 stars`} className={s.ratingCell}>
      <span aria-hidden="true" className={s.starsOn}>
        {'★'.repeat(n)}
        <span className={s.starsOff}>{'★'.repeat(5 - n)}</span>
      </span>
      <span aria-hidden="true" className={s.statNote}>
        {n}/5
      </span>
    </span>
  );
}

// Every visitor review, newest first, filterable by flavour and rating. Removing one is red and confirmed.
export function AdminReviews({ reviews, flavours }: { reviews: AdminReview[]; flavours: { id: number; name: string }[] }) {
  const router = useRouter();
  const [toast, showToast] = useToast();
  const [flavour, setFlavour] = useState('all');
  const [stars, setStars] = useState('all');
  const [removing, setRemoving] = useState<AdminReview | null>(null);
  const [busy, startTransition] = useTransition();

  const average = reviews.length ? (reviews.reduce((n, r) => n + r.rating, 0) / reviews.length).toFixed(1) : '0';
  const matches = reviews.filter((r) => (flavour === 'all' || String(r.flavourId) === flavour) && (stars === 'all' || String(r.rating) === stars));
  const filtered = flavour !== 'all' || stars !== 'all';

  const remove = (r: AdminReview) =>
    startTransition(async () => {
      const result = await removeReview(r.id);
      showToast(result.ok ? 'review removed. gone, like the protein.' : result.message);
      setRemoving(null);
      router.refresh();
    });

  return (
    <>
      <ReviewsHead meta={reviews.length ? `${plural(reviews.length, 'review')} · average ${average}/5` : '0 reviews'} />
      {reviews.length === 0 ? (
        <div className={s.empty}>
          <Icon name="star" size={56} />
          <h2 className={s.emptyTitle}>no reviews yet. nobody has an opinion about nothing.</h2>
          <p className={s.emptyBody}>when visitors review a flavour, it&apos;ll show up here.</p>
        </div>
      ) : (
        <>
          <div className={s.filters}>
            <div className={s.field} style={{ width: 260 }}>
              <label htmlFor="review-flavour" className={s.fieldLabel}>
                flavour
              </label>
              <div className={s.inputWrap}>
                <select id="review-flavour" value={flavour} onChange={(e) => setFlavour(e.target.value)} className={s.select}>
                  <option value="all">all flavours</option>
                  {flavours.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </select>
                <span className={s.inputIcon} style={{ right: 14 }}>
                  <Icon name="chevron-down" size={18} />
                </span>
              </div>
            </div>
            <div className={s.field} style={{ width: 180 }}>
              <label htmlFor="review-stars" className={s.fieldLabel}>
                rating
              </label>
              <div className={s.inputWrap}>
                <select id="review-stars" value={stars} onChange={(e) => setStars(e.target.value)} className={s.select}>
                  <option value="all">any rating</option>
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {plural(n, 'star')}
                    </option>
                  ))}
                </select>
                <span className={s.inputIcon} style={{ right: 14 }}>
                  <Icon name="chevron-down" size={18} />
                </span>
              </div>
            </div>
            <span role="status" className={s.count}>
              {filtered ? `${matches.length} of ${reviews.length} reviews` : `showing all ${reviews.length}`}
            </span>
          </div>

          {matches.length === 0 ? (
            <div className={s.empty} style={{ padding: '56px 24px' }}>
              <h2 className={s.emptyTitle}>no reviews match. tough crowd, or no crowd.</h2>
              <p className={s.emptyBody}>try a different flavour or rating.</p>
              <Button variant="outline" icon="x" onClick={() => (setFlavour('all'), setStars('all'))} style={{ marginTop: 6 }}>
                clear filters
              </Button>
            </div>
          ) : (
            <div role="table" aria-label="reviews" className={s.table}>
              <div role="row" className={cx(s.headRow, s.reviews)}>
                <span role="columnheader">flavour</span>
                <span role="columnheader">rating</span>
                <span role="columnheader">review</span>
                <span role="columnheader">reviewer</span>
                <span role="columnheader">date</span>
                <span role="columnheader" className={s.right}>
                  action
                </span>
              </div>
              {matches.map((r) => (
                <div key={r.id} role="row" className={cx(s.row, s.reviews)}>
                  <span role="cell" className={s.flavourCell}>
                    <FlavourArt art={{ ...r.art, slug: null }} alt="" sizes="40px" className={s.popularArt} />
                    {r.flavour}
                  </span>
                  <StarCell n={r.rating} />
                  <span role="cell" className={s.reviewText}>
                    {r.body || <span className={s.statNote}>(stars only, no words)</span>}
                  </span>
                  <span role="cell" className={s.reviewer}>
                    {r.email}
                  </span>
                  <span role="cell" className={s.when}>
                    <OrderDate iso={r.createdAt} />
                  </span>
                  <span role="cell" className={s.actions}>
                    <button type="button" className={s.danger} onClick={() => setRemoving(r)} aria-label={`remove review by ${r.email}`}>
                      <Icon name="trash-2" size={16} />
                      remove
                    </button>
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {removing && (
        <DangerDialog
          title="remove this review? this can't be undone."
          body="it will be taken off the shop page and deleted for good. the reviewer won't be told."
          onCancel={() => setRemoving(null)}
          actions={
            <>
              <span className={s.grow} />
              <Button variant="outline" onClick={() => setRemoving(null)} disabled={busy}>
                cancel
              </Button>
              <button type="button" className={s.dangerSolid} onClick={() => remove(removing)} disabled={busy}>
                <Icon name="trash-2" size={18} />
                remove
              </button>
            </>
          }
        >
          <blockquote className={s.quote}>
            <span className={s.quoteHead}>
              {removing.flavour} · <span aria-label={`${removing.rating} out of 5 stars`}>{'★'.repeat(removing.rating)}</span>
              <span className={s.starsOff}>{'★'.repeat(5 - removing.rating)}</span> {removing.rating}/5
            </span>
            {removing.body && <span>&quot;{removing.body}&quot;</span>}
            <span className={s.statNote}>
              {removing.email} · <OrderDate iso={removing.createdAt} />
            </span>
          </blockquote>
        </DangerDialog>
      )}
      {toast}
    </>
  );
}
