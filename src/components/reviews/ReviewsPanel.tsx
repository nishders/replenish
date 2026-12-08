'use client';

import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { deleteMyReview, saveReview } from '@/app/shop/review-actions';
import { Button } from '@/components/ds/Button';
import { Icon } from '@/components/ds/Icon';
import { IconButton } from '@/components/ds/IconButton';
import { Message } from '@/components/ds/Message';
import { OrderDate } from '@/components/order/OrderDate';
import { FlavourArt } from '@/components/product/FlavourArt';
import { LOGIN_HREF, SIGNUP_HREF } from '@/components/site/content';
import { checkReview, MAX_REVIEW, RATING_LABELS, REVIEWS_PAGE, reviewsHref, starsText, type Review } from '@/lib/reviews';
import { getBrowserSupabase } from '@/lib/supabase-browser';
import type { Product } from '@/lib/supabase';
import { useAuth } from '@/lib/useAuth';
import s from './reviews.module.css';

const cx = (...k: (string | false | undefined)[]) => k.filter(Boolean).join(' ');
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

const SORTS = { newest: 'newest', high: 'highest rated', low: 'lowest rated' } as const;
type Sort = keyof typeof SORTS;
const byNewest = (a: Review, b: Review) => b.createdAt.localeCompare(a.createdAt);
const COMPARE: Record<Sort, (a: Review, b: Review) => number> = {
  newest: byNewest,
  high: (a, b) => b.rating - a.rating || byNewest(a, b),
  low: (a, b) => a.rating - b.rating || byNewest(a, b),
};

const STAR_PATH = 'M12 2.6l2.85 6 6.55.8-4.83 4.55 1.25 6.5L12 17.2l-5.82 3.25 1.25-6.5L2.6 9.4l6.55-.8z';

// Reviews for one flavour, read straight from the browser (anyone may read them).
// `canWrite`: null when logged out, otherwise whether this person has ordered the flavour.
// Waits for `ready` (we know who's logged in) so the "who can write" box doesn't flicker.
function useReviews(productId: number, userId: string | undefined, ready: boolean) {
  const [state, setState] = useState<{ status: 'loading' | 'ok' | 'error'; reviews: Review[]; canWrite: boolean | null }>({ status: 'loading', reviews: [], canWrite: null });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    const supabase = getBrowserSupabase();
    Promise.all([
      supabase.from('reviews').select('id, rating, body, display_name, created_at, user_id').eq('product_id', productId).order('created_at', { ascending: false }).limit(500),
      userId ? supabase.rpc('has_ordered', { p_product_id: productId }) : Promise.resolve({ data: null, error: null }),
    ]).then(([list, ordered]) => {
      if (cancelled) return;
      if (list.error) return setState((x) => ({ ...x, status: 'error' }));
      setState({
        status: 'ok',
        canWrite: userId ? ordered.data === true : null,
        reviews: list.data.map((r) => ({ id: r.id, rating: r.rating, body: r.body, displayName: r.display_name, createdAt: r.created_at, mine: r.user_id === userId })),
      });
    });
    return () => void (cancelled = true);
  }, [productId, userId, ready, attempt]);

  const reload = useCallback(() => {
    setState((x) => ({ ...x, status: 'loading' }));
    setAttempt((n) => n + 1);
  }, []);
  return { ...state, reload };
}

function Byline({ review }: { review: Review }) {
  return (
    <div className={s.byline}>
      <span className={s.name}>{review.displayName}</span>
      <span className={s.date}>
        <OrderDate iso={review.createdAt} />
      </span>
      <span className={s.verified}>
        <Icon name="check" size={12} />
        verified non-drinker
      </span>
    </div>
  );
}

function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span role="img" aria-label={`${n} out of 5 stars`} className={cx(s.stars, className)}>
      {starsText(n)}
    </span>
  );
}

function Summary({ product, reviews }: { product: Product; reviews: Review[] }) {
  const count = reviews.length;
  const avg = count ? reviews.reduce((n, r) => n + r.rating, 0) / count : 0;
  return (
    <section className={s.summary}>
      <div className={s.flavour}>
        <FlavourArt art={{ ...product, slug: null }} alt={`${product.name} can`} sizes="112px" className={s.art} />
        <div className={s.flavourCopy}>
          <span className={s.kicker}>reviews for</span>
          <h2 id="reviews-title" className={s.title}>
            {product.name}
          </h2>
          <p className={s.hand}>real opinions. fake drink.</p>
        </div>
      </div>
      <div className={s.scoreCard}>
        <div className={s.score}>
          {count ? <span className={s.average}>{avg.toFixed(1)}</span> : <span className={cx(s.average, s.averageNone)} aria-hidden="true">–</span>}
          <span role="img" aria-label={count ? `average rating ${avg.toFixed(1)} out of 5 stars` : 'no ratings yet'} className={s.bigStars}>
            {starsText(Math.round(avg))}
          </span>
          <span className={s.count}>{plural(count, 'review')}</span>
        </div>
        <ul aria-label="how many reviews gave each star rating" className={s.dist}>
          {[5, 4, 3, 2, 1].map((k) => {
            const c = reviews.filter((r) => r.rating === k).length;
            return (
              <li key={k} aria-label={`${plural(k, 'star')}: ${plural(c, 'review')}`} className={s.distRow}>
                <span aria-hidden="true">{k} ★</span>
                <span aria-hidden="true" className={s.track}>
                  <span className={s.fill} style={{ width: `${count ? Math.round((c / count) * 100) : 0}%` }} />
                </span>
                <span aria-hidden="true" className={s.right}>
                  {c}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function Eligibility({ product, canWrite, hasMine, onWrite }: { product: Product; canWrite: boolean | null; hasMine: boolean; onWrite: () => void }) {
  const router = useRouter();
  const back = encodeURIComponent(reviewsHref(product.slug));
  if (canWrite === null) {
    return (
      <div className={s.loggedOut}>
        <p className={s.loggedOutTitle}>log in to leave a review</p>
        <p className={s.muted}>only people who&apos;ve ordered a flavour can judge it. ordering is free, so that&apos;s everyone, eventually.</p>
        <div className={s.buttons}>
          <Button icon="user" quip="you, allegedly" onClick={() => router.push(`${LOGIN_HREF}?next=${back}`)}>
            log in
          </Button>
          <Button variant="outline" quip="takes 20 seconds. less than nothing." onClick={() => router.push(`${SIGNUP_HREF}?next=${back}`)}>
            sign up
          </Button>
        </div>
      </div>
    );
  }
  if (hasMine) {
    return (
      <div className={s.writeRow}>
        <Button size="lg" variant="outline" icon="star" quip="second opinions welcome" onClick={onWrite}>
          edit your review
        </Button>
        <span className={s.aside}>you&apos;ve judged this one already.</span>
      </div>
    );
  }
  if (!canWrite) {
    return (
      <div className={s.locked}>
        <Button size="lg" icon="star" disabled>
          write a review
        </Button>
        <p className={cx(s.muted, s.lockNote)}>
          <Icon name="lock" size={16} />
          order it first. it&apos;s free. we checked.
        </p>
      </div>
    );
  }
  return (
    <div className={s.writeRow}>
      <Button size="lg" icon="star" magnetic quip="judge away" onClick={onWrite}>
        write a review
      </Button>
      <span className={s.aside}>quicker than drinking it ~</span>
    </div>
  );
}

function ReviewForm({ product, mine, onDone, onCancel }: { product: Product; mine?: Review; onDone: (msg: string) => void; onCancel: () => void }) {
  const [rating, setRating] = useState(mine?.rating ?? 0);
  const [body, setBody] = useState(mine?.body ?? '');
  const [tried, setTried] = useState(false);
  const [posting, setPosting] = useState(false);
  const [failure, setFailure] = useState<string>();

  const problems = checkReview(rating, body);
  const starError = tried && problems.rating;
  const tooLong = !!problems.body;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (posting) return;
    setTried(true);
    setFailure(undefined);
    if (problems.rating || problems.body) return;
    setPosting(true);
    const result = await saveReview(product.id, rating, body);
    if (!result.ok) {
      setPosting(false);
      return setFailure(result.message);
    }
    onDone(mine ? 'review updated. nish noticed.' : 'review posted. nish thanks you for your service.');
  };

  return (
    <form noValidate onSubmit={submit} aria-labelledby="review-form-title" className={s.form}>
      <Button variant="text" size="sm" icon="arrow-left" disabled={posting} onClick={onCancel} style={{ alignSelf: 'flex-start' }}>
        back to reviews
      </Button>
      <div className={s.formHead}>
        <FlavourArt art={{ ...product, slug: null }} alt="" sizes="80px" className={s.artSmall} />
        <div className={s.flavourCopy}>
          <h2 id="review-form-title" className={s.formTitle}>
            {mine ? 'edit your review' : `review ${product.name}`}
          </h2>
          <p className={s.formHand}>honesty encouraged. it&apos;s free either way.</p>
        </div>
      </div>

      <fieldset aria-describedby={starError ? 'review-picked review-stars-error' : 'review-picked'} className={s.fieldset}>
        <legend className={s.legend}>
          your rating <span className={s.optional}>(required)</span>
        </legend>
        <div className={cx(s.starRow, starError && s.starRowError)}>
          {[1, 2, 3, 4, 5].map((k) => (
            <span key={k} className={s.starSlot}>
              <input
                className={s.starInput}
                type="radio"
                name="review-rating"
                id={`review-star-${k}`}
                value={k}
                checked={rating === k}
                disabled={posting}
                onChange={() => setRating(k)}
              />
              <label className={s.starLabel} htmlFor={`review-star-${k}`}>
                <svg aria-hidden="true" width="52" height="52" viewBox="0 0 24 24">
                  <path d={STAR_PATH} stroke="#0F2422" strokeWidth="1.7" strokeLinejoin="round" fill={k <= rating ? 'var(--zest-500)' : 'var(--cream-50)'} />
                </svg>
                <span className={s.srOnly}>
                  {plural(k, 'star')}: {RATING_LABELS[k - 1]}
                </span>
              </label>
            </span>
          ))}
        </div>
        <p id="review-picked" aria-live="polite" className={s.picked}>
          <span className={s.pickedLabel}>{rating ? RATING_LABELS[rating - 1] : 'tap a star. any star.'}</span>
          <span className={s.pickedNum}>{rating ? `${rating} of 5 stars` : 'no stars picked yet'}</span>
        </p>
        {starError && (
          <p id="review-stars-error" role="alert" className={s.error}>
            <Icon name="circle-alert" size={18} />
            pick some stars first
          </p>
        )}
      </fieldset>

      <div className={s.textField}>
        <label htmlFor="review-text" className={s.textLabel}>
          your review <span className={s.optional}>(optional)</span>
        </label>
        <textarea
          id="review-text"
          rows={5}
          placeholder="how did it feel to drink nothing?"
          value={body}
          disabled={posting}
          onChange={(e) => setBody(e.target.value)}
          aria-invalid={tooLong}
          aria-describedby={tooLong ? 'review-count review-long' : 'review-count'}
          className={cx(s.textarea, tooLong && s.textareaError)}
        />
        <div className={s.textFoot}>
          {tooLong ? (
            <p id="review-long" role="alert" className={s.error}>
              <Icon name="circle-alert" size={18} />
              {problems.body}
            </p>
          ) : (
            <span className={s.hint}>a few words is plenty. it&apos;s nothing, after all.</span>
          )}
          <span id="review-count" className={cx(s.counter, tooLong && s.counterOver)}>
            {body.length}/{MAX_REVIEW}
            <span className={s.srOnly}> characters used</span>
          </span>
        </div>
      </div>

      <p className={s.beNice}>
        <Icon name="heart" size={16} />
        be nice. it&apos;s a fake drink, but nish is a real person.
      </p>

      {failure && (
        <Message tone="error" title="couldn't post that">
          {failure}
        </Message>
      )}

      <div className={s.formActions}>
        {posting ? (
          <button type="button" disabled aria-disabled="true" className={s.posting}>
            <span aria-hidden="true" className={s.spin} />
            posting…
            <span role="status" className={s.srOnly}>
              posting your review
            </span>
          </button>
        ) : (
          <Button type="submit" size="lg" icon="check" confetti quip="0g of opinion, delivered">
            {mine ? 'save changes' : 'post review'}
          </Button>
        )}
        <Button variant="outline" size="lg" disabled={posting} onClick={onCancel}>
          cancel
        </Button>
      </div>
    </form>
  );
}

function DeleteDialog({ mine, busy, onCancel, onConfirm }: { mine: Review; busy: boolean; onCancel: () => void; onConfirm: () => void }) {
  return (
    <div className={s.dialogScrim} onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="review-delete-title" aria-describedby="review-delete-desc" className={s.dialog} onClick={(e) => e.stopPropagation()}>
        <div className={s.dialogHead}>
          <span className={s.dangerDot}>
            <Icon name="trash-2" size={22} />
          </span>
          <div className={s.flavourCopy}>
            <h2 id="review-delete-title" className={s.dialogTitle}>
              delete your review?
            </h2>
            <p id="review-delete-desc" className={s.body}>
              your opinion of nothing will be lost forever.
            </p>
          </div>
        </div>
        <blockquote className={s.quote}>
          <Stars n={mine.rating} />
          {mine.body && <span>{mine.body}</span>}
        </blockquote>
        <div className={s.dialogActions}>
          <Button variant="outline" onClick={onCancel} disabled={busy}>
            cancel
          </Button>
          <button type="button" className={s.dangerSolid} onClick={onConfirm} disabled={busy}>
            <Icon name="trash-2" size={18} />
            delete
          </button>
        </div>
      </div>
    </div>
  );
}

function Loading() {
  return (
    <div aria-busy="true" className={s.loading}>
      <p role="status" className={s.count}>
        loading reviews…
      </p>
      <div aria-hidden="true" className={cx(s.skel, s.flavour)}>
        <span className={s.sk} style={{ width: 112, height: 112, borderRadius: 24 }} />
        <div className={s.flavourCopy} style={{ gap: 12 }}>
          <span className={s.sk} style={{ width: 90, height: 12 }} />
          <span className={s.sk} style={{ width: 'min(260px, 50vw)', height: 32 }} />
          <span className={s.sk} style={{ width: 180, height: 16 }} />
        </div>
      </div>
      <div aria-hidden="true" className={cx(s.skel, s.skCard)} style={{ height: 168 }} />
      {[1, 2, 3].map((k) => (
        <div key={k} aria-hidden="true" className={cx(s.skel, s.skCard)}>
          <span className={s.sk} style={{ width: 110, height: 16 }} />
          <span className={s.sk} style={{ height: 14 }} />
          <span className={s.sk} style={{ width: '72%', height: 14 }} />
        </div>
      ))}
    </div>
  );
}

// The reviews panel for one flavour. Opened from the shop card's rating line (and "review this" on my orders).
export function ReviewsPanel({ product, onClose }: { product: Product; onClose: () => void }) {
  const router = useRouter();
  const { user, ready } = useAuth();
  const { status, reviews, canWrite, reload } = useReviews(product.id, user?.id, ready);
  const [view, setView] = useState<'list' | 'form'>('list');
  const [sort, setSort] = useState<Sort>('newest');
  const [showAll, setShowAll] = useState(false);
  const [justPosted, setJustPosted] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string>();
  const closeButton = useRef<HTMLDivElement>(null);

  // Escape closes; the shop behind doesn't scroll while the panel is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && !deleting && onClose();
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButton.current?.querySelector('button')?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, deleting]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(undefined), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  const mine = reviews.find((r) => r.mine);
  const others = reviews.filter((r) => !r.mine).sort(COMPARE[sort]);
  const firstPage = mine ? REVIEWS_PAGE - 1 : REVIEWS_PAGE;
  const shown = showAll ? others : others.slice(0, firstPage);

  const afterSave = (msg: string) => {
    setView('list');
    setSort('newest');
    setJustPosted(true);
    setToast(msg);
    reload();
    router.refresh(); // shop card rating lines
  };

  const confirmDelete = async () => {
    setBusy(true);
    const result = await deleteMyReview(product.id);
    setBusy(false);
    setDeleting(false);
    setToast(result.ok ? 'review deleted. your opinion of nothing is gone.' : result.message);
    if (result.ok) {
      setJustPosted(false);
      reload();
      router.refresh();
    }
  };

  return (
    <div className={s.panelRoot}>
      <div aria-hidden="true" className={s.scrim} onClick={onClose} />
      <section role="dialog" aria-modal="true" aria-labelledby="reviews-title" className={s.panel}>
        <div className={s.bar}>
          <span className={s.label}>flavour reviews</span>
          <div ref={closeButton}>
            <IconButton icon="x" label="close reviews" quip="nope" onClick={onClose} />
          </div>
        </div>

        <div className={s.scroll}>
          {status === 'loading' && <Loading />}

          {status === 'error' && (
            <div className={s.failed}>
              <div className={s.flavour}>
                <FlavourArt art={{ ...product, slug: null }} alt={`${product.name} can`} sizes="112px" className={s.art} />
                <div className={s.flavourCopy}>
                  <span className={s.kicker}>reviews for</span>
                  <h2 id="reviews-title" className={s.title}>
                    {product.name}
                  </h2>
                </div>
              </div>
              <div style={{ width: '100%' }}>
                <Message tone="error" title="we couldn't load the reviews.">
                  the opinions are out there somewhere. check your connection and try again.
                </Message>
              </div>
              <Button size="lg" quip="once more, with feeling" onClick={reload}>
                try again
              </Button>
              <p className={s.emptyAside}>the reviews are fine. probably. they&apos;re about nothing.</p>
            </div>
          )}

          {status === 'ok' && view === 'form' && <ReviewForm product={product} mine={mine} onDone={afterSave} onCancel={() => setView('list')} />}

          {status === 'ok' && view === 'list' && (
            <>
              <Summary product={product} reviews={reviews} />
              <div className={s.eligibility}>
                <Eligibility product={product} canWrite={canWrite} hasMine={!!mine} onWrite={() => setView('form')} />
              </div>

              {reviews.length === 0 ? (
                <div className={s.empty}>
                  <span aria-hidden="true" className={s.doodle} style={{ top: 40, left: 72, fontSize: 44, transform: 'rotate(-14deg)' }}>
                    ☆
                  </span>
                  <span aria-hidden="true" className={s.doodle} style={{ top: 56, right: 80, fontSize: 34, transform: 'rotate(10deg)' }}>
                    ?
                  </span>
                  <span aria-hidden="true" className={s.doodle} style={{ top: 118, left: 64, fontSize: 26, transform: 'rotate(-6deg)' }}>
                    0g
                  </span>
                  <IconButton icon="star" label="no reviews yet" size={104} rattle quip="no stars here. plenty available." />
                  <h3 className={s.emptyTitle}>no reviews yet. be the first to judge nothing.</h3>
                  <p className={s.emptyAside}>the bar is on the floor. step over it.</p>
                </div>
              ) : (
                <>
                  <div className={s.listHead}>
                    <h3 className={s.fromReal}>✶ from real visitors (who received nothing)</h3>
                    <div role="group" aria-label="sort reviews" className={s.sorts}>
                      <span aria-hidden="true" className={s.sortLabel}>
                        sort
                      </span>
                      {(Object.keys(SORTS) as Sort[]).map((k) => (
                        <button key={k} type="button" aria-pressed={sort === k} className={s.pill} onClick={() => setSort(k)}>
                          {SORTS[k]}
                        </button>
                      ))}
                    </div>
                  </div>
                  <ul aria-label="reviews from real visitors" className={s.list}>
                    {mine && (
                      <li className={cx(s.item, s.mine)}>
                        <div className={s.mineTop}>
                          <span className={s.tagDark}>your review</span>
                          {justPosted && <span className={s.tagLight}>just posted</span>}
                          <Stars n={mine.rating} className={s.mineStars} />
                        </div>
                        {mine.body && <p className={s.body}>{mine.body}</p>}
                        <Byline review={mine} />
                        <div className={s.mineActions}>
                          <button type="button" className={s.textButton} onClick={() => setView('form')}>
                            edit
                          </button>
                          <button type="button" className={cx(s.textButton, s.textDanger)} onClick={() => setDeleting(true)}>
                            delete
                          </button>
                        </div>
                      </li>
                    )}
                    {shown.map((r) => (
                      <li key={r.id} className={s.item}>
                        <Stars n={r.rating} />
                        {r.body && <p className={s.body}>{r.body}</p>}
                        <Byline review={r} />
                      </li>
                    ))}
                  </ul>
                  {others.length > firstPage &&
                    (showAll ? (
                      <p className={s.more}>✶ that&apos;s every review. all {reviews.length} of them. ✶</p>
                    ) : (
                      <div className={s.more}>
                        <Button variant="outline" size="lg" quip="dig deeper into nothing" onClick={() => setShowAll(true)}>
                          load more
                        </Button>
                        showing {REVIEWS_PAGE} of {reviews.length}
                      </div>
                    ))}
                </>
              )}
            </>
          )}
        </div>

        {toast && (
          <div role="status" aria-live="polite" className={s.toast}>
            <span aria-hidden="true" className={s.toastStar}>
              ✶
            </span>
            {toast}
          </div>
        )}
        {deleting && mine && <DeleteDialog mine={mine} busy={busy} onCancel={() => setDeleting(false)} onConfirm={confirmDelete} />}
      </section>
    </div>
  );
}
