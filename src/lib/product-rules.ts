// Rules for a flavour, shared by the admin form (instant feedback) and the server (final check).
// The database enforces the same rules again, so nothing can slip past either.

export const MAX_DESCRIPTION = 80;
export const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const IMAGE_BUCKET = 'pack-images';

export type ProductInput = { name: string; description: string; colour: string; sortOrder: string; hasImage: boolean };
export type ProductErrors = Partial<Record<'name' | 'description' | 'colour' | 'sortOrder' | 'image', string>>;

export const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);

export function checkProduct(p: ProductInput): ProductErrors {
  const e: ProductErrors = {};
  if (!p.name.trim()) e.name = 'name is required.';
  if (p.description.length > MAX_DESCRIPTION) e.description = `keep it to ${MAX_DESCRIPTION} characters or fewer.`;
  if (!isHex(p.colour)) e.colour = 'use a 6-digit hex code, like #F5E08C.';
  if (!/^\d+$/.test(p.sortOrder) || Number(p.sortOrder) < 1) e.sortOrder = 'use a whole number, 1 or more.';
  if (!p.hasImage) e.image = 'add a pack image.';
  return e;
}

export function checkImage(file: File): string | undefined {
  if (!IMAGE_TYPES.includes(file.type)) {
    const ext = file.name.split('.').pop()?.toLowerCase() || 'unknown';
    return `that's a .${ext} file. use png, jpg or webp.`;
  }
  if (file.size > MAX_IMAGE_BYTES) return `that image is ${formatBytes(file.size)}. the limit is 2 MB.`;
}

export const formatBytes = (b: number) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

// "Mint, Theoretically!" -> "mint-theoretically"
export const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'flavour';
