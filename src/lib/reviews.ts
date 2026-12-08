// Visitor reviews: shared limits, types and display helpers.

export const MAX_REVIEW = 300;
export const REVIEWS_PAGE = 10;
export const RATING_LABELS = ['tasted like nothing', 'barely nothing', 'a solid nothing', 'great nothing', 'the best nothing i never had'];

export type Review = { id: number; rating: number; body: string; displayName: string; createdAt: string; mine: boolean };
export type Rating = { average: number; count: number };

export const starsText = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n);
export const reviewsHref = (slug: string) => `/shop?reviews=${encodeURIComponent(slug)}`;

export function checkReview(rating: number, body: string) {
  return {
    rating: rating >= 1 && rating <= 5 && Number.isInteger(rating) ? undefined : 'pick some stars first',
    body: body.length > MAX_REVIEW ? `too long by ${body.length - MAX_REVIEW} character${body.length - MAX_REVIEW === 1 ? '' : 's'}. keep it to ${MAX_REVIEW} or fewer.` : undefined,
  };
}
