'use server';

import { revalidatePath } from 'next/cache';
import { checkReview } from '@/lib/reviews';
import { getServerSupabase } from '@/lib/supabase-server';

// Writing, editing and deleting your own review. Runs as the logged-in person, so the database
// rules decide (logged in + ordered that flavour to write; only your own to edit or delete).

export type ReviewResult = { ok: true } | { ok: false; message: string };

const FAILED: ReviewResult = { ok: false, message: "that didn't save. nothing was changed. try again?" };

export async function saveReview(productId: number, rating: number, body: string): Promise<ReviewResult> {
  const problems = checkReview(rating, body);
  if (problems.rating || problems.body) return { ok: false, message: problems.rating ?? problems.body! };

  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'log in to leave a review.' };

  // One review per person per flavour: update yours if it exists, otherwise write a new one.
  const fields = { rating, body: body.trim() };
  const { data: updated, error: updateError } = await supabase.from('reviews').update(fields).eq('product_id', productId).eq('user_id', user.id).select('id');
  if (updateError) return (console.error('[reviews] update', updateError.message), FAILED);
  if (!updated.length) {
    const { error } = await supabase.from('reviews').insert({ product_id: productId, ...fields });
    if (error) {
      console.error('[reviews] insert', error.code, error.message);
      return error.code === '42501' ? { ok: false, message: "order it first. it's free. we checked." } : FAILED;
    }
  }
  revalidatePath('/', 'layout');
  return { ok: true };
}

export async function deleteMyReview(productId: number): Promise<ReviewResult> {
  const supabase = await getServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, message: 'log in first.' };
  const { error } = await supabase.from('reviews').delete().eq('product_id', productId).eq('user_id', user.id);
  if (error) return (console.error('[reviews] delete', error.message), FAILED);
  revalidatePath('/', 'layout');
  return { ok: true };
}
