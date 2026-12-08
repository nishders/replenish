'use server';

import { revalidatePath } from 'next/cache';
import { checkAdmin } from '@/lib/admin';
import { checkProduct, IMAGE_BUCKET, slugify, type ProductErrors } from '@/lib/product-rules';
import type { SupabaseClient } from '@supabase/supabase-js';

// Admin changes to flavours. Every query runs as the logged-in person, so the database rules
// (is_admin() in each policy) decide whether it's allowed; the checks here only give friendlier messages.

export type ActionResult = { ok: true; id?: number } | { ok: false; message: string; errors?: ProductErrors };

export type ProductDraft = { id?: number; name: string; description: string; colour: string; sortOrder: string; imagePath: string };

const NOT_ADMIN: ActionResult = { ok: false, message: 'only admins can do that.' };
const FAILED: ActionResult = { ok: false, message: "that didn't save. nothing was changed. try again?" };

const bucketPrefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/`;
const uploadedPath = (url: string | null | undefined) => (url?.startsWith(bucketPrefix) ? url.slice(bucketPrefix.length) : null);
const isAllowedImage = (url: string) => url.startsWith(bucketPrefix) || /^\/packs\/[a-z0-9-]+\.png$/.test(url);

// Pages that show flavours need to pick up the change straight away.
function refreshPages() {
  revalidatePath('/', 'layout');
}

async function removeUpload(supabase: SupabaseClient, url: string | null | undefined) {
  const path = uploadedPath(url);
  if (path) await supabase.storage.from(IMAGE_BUCKET).remove([path]);
}

async function uniqueSlug(supabase: SupabaseClient, name: string) {
  const base = slugify(name);
  const { data } = await supabase.from('products').select('slug').like('slug', `${base}%`);
  const taken = new Set((data ?? []).map((r) => r.slug));
  let slug = base;
  for (let n = 2; taken.has(slug); n++) slug = `${base}-${n}`;
  return slug;
}

export async function saveProduct(draft: ProductDraft): Promise<ActionResult> {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return NOT_ADMIN;

  const errors = checkProduct({ ...draft, hasImage: !!draft.imagePath });
  if (draft.imagePath && !isAllowedImage(draft.imagePath)) errors.image = 'that image needs uploading again.';
  if (Object.keys(errors).length) return { ok: false, message: 'some fields need fixing.', errors };

  const fields = {
    name: draft.name.trim(),
    description: draft.description.trim(),
    colour: draft.colour.toUpperCase(),
    sort_order: Number(draft.sortOrder),
    image_path: draft.imagePath,
  };

  if (draft.id) {
    const { data: before } = await supabase.from('products').select('image_path').eq('id', draft.id).single();
    const { error } = await supabase.from('products').update(fields).eq('id', draft.id);
    if (error) return (console.error('[admin] update', error.message), FAILED);
    if (before && before.image_path !== fields.image_path) await removeUpload(supabase, before.image_path);
    refreshPages();
    return { ok: true, id: draft.id };
  }

  const slug = await uniqueSlug(supabase, fields.name);
  const { data, error } = await supabase.from('products').insert({ ...fields, slug, price: 0 }).select('id').single();
  if (error || !data) return (console.error('[admin] insert', error?.message), FAILED);
  refreshPages();
  return { ok: true, id: data.id };
}

export async function setProductLive(id: number, live: boolean): Promise<ActionResult> {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return NOT_ADMIN;
  const { error } = await supabase.from('products').update({ is_live: live }).eq('id', id);
  if (error) return (console.error('[admin] set live', error.message), FAILED);
  refreshPages();
  return { ok: true, id };
}

// Removes any visitor's review (the database only lets admins delete other people's reviews).
export async function removeReview(id: number): Promise<ActionResult> {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return NOT_ADMIN;
  const { error } = await supabase.from('reviews').delete().eq('id', id);
  if (error) return (console.error('[admin] remove review', error.message), FAILED);
  refreshPages();
  return { ok: true };
}

// Past orders keep the flavour's name (saved with each order item), so deleting never breaks them.
export async function deleteProduct(id: number): Promise<ActionResult> {
  const { supabase, isAdmin } = await checkAdmin();
  if (!isAdmin) return NOT_ADMIN;
  const { data: product } = await supabase.from('products').select('image_path').eq('id', id).single();
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) return (console.error('[admin] delete', error.message), FAILED);
  await removeUpload(supabase, product?.image_path);
  refreshPages();
  return { ok: true };
}
