'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, type DragEvent, type FormEvent } from 'react';
import { saveProduct } from '@/app/admin/actions';
import { Button } from '@/components/ds/Button';
import { Icon } from '@/components/ds/Icon';
import { Sticker } from '@/components/ds/Sticker';
import { TextField } from '@/components/ds/TextField';
import { tint } from '@/components/product/FlavourArt';
import { checkImage, checkProduct, formatBytes, IMAGE_BUCKET, IMAGE_TYPES, isHex, MAX_DESCRIPTION, type ProductErrors } from '@/lib/product-rules';
import { getBrowserSupabase } from '@/lib/supabase-browser';
import type { Product } from '@/lib/supabase';
import s from './admin.module.css';

const cx = (...k: (string | false | undefined)[]) => k.filter(Boolean).join(' ');

// The pack image: either the one already saved, or a newly picked file (uploaded on save).
type Picked = { url: string; name: string; meta: string; file?: File };

const existingImage = (url: string): Picked => {
  const name = decodeURIComponent(url.split('/').pop() ?? 'pack image');
  return { url, name, meta: `current image · ${(name.split('.').pop() ?? '').toUpperCase()}` };
};

// Preview-only add-to-cart: hovering says so, clicking shakes and says nothing was added.
function PreviewCta() {
  const [state, setState] = useState<'idle' | 'hover' | 'poke'>('idle');
  useEffect(() => {
    if (state !== 'poke') return;
    const t = setTimeout(() => setState('idle'), 1600);
    return () => clearTimeout(t);
  }, [state]);
  const label = state === 'poke' ? "nothing added. it's a preview." : state === 'hover' ? 'shop preview only' : 'add to cart';
  const icon = state === 'poke' ? 'check' : state === 'hover' ? 'eye' : 'plus';
  return (
    <span
      className={s.cardCta}
      onMouseEnter={() => state !== 'poke' && setState('hover')}
      onMouseLeave={() => state !== 'poke' && setState('idle')}
      onClick={(e) => {
        const el = e.currentTarget;
        if (el.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          el.animate(
            [{ transform: 'none' }, { transform: 'translateX(-6px) rotate(-1.5deg)' }, { transform: 'translateX(5px) rotate(1deg)' }, { transform: 'translateX(-3px)' }, { transform: 'none' }],
            { duration: 380, easing: 'ease-out' },
          );
        }
        setState('poke');
      }}
    >
      <Button size="sm" icon={icon} fullWidth quip="look, don't add." aria-label="add to cart (shop preview only, does nothing here)">
        {label}
      </Button>
    </span>
  );
}

export function ProductForm({ product, nextSort }: { product?: Product; nextSort: number }) {
  const router = useRouter();
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [hex, setHex] = useState(product?.colour.toUpperCase() ?? '#A6DED7');
  const [lastGoodHex, setLastGoodHex] = useState(hex);
  const [sortOrder, setSortOrder] = useState(String(product?.sort_order ?? nextSort));
  const [image, setImage] = useState<Picked | null>(product?.image_path ? existingImage(product.image_path) : null);
  const [errors, setErrors] = useState<ProductErrors>({});
  const [formError, setFormError] = useState<string>();
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);

  // Free the in-browser preview URL when the picked file changes or the form closes.
  useEffect(() => () => void (image?.file && URL.revokeObjectURL(image.url)), [image]);

  const colour = isHex(hex) ? hex : lastGoodHex;
  const clearError = (k: keyof ProductErrors) => setErrors((e) => ({ ...e, [k]: undefined }));
  const setColour = (v: string) => {
    setHex(v);
    if (isHex(v)) setLastGoodHex(v.toUpperCase());
    clearError('colour');
  };

  const pick = (file: File | undefined) => {
    setDragging(false);
    if (!file) return;
    const problem = checkImage(file);
    if (problem) return setErrors((e) => ({ ...e, image: problem }));
    const ext = (file.name.split('.').pop() ?? '').toUpperCase();
    setImage({ url: URL.createObjectURL(file), name: file.name, meta: `${formatBytes(file.size)} · ${ext}`, file });
    clearError('image');
  };

  const cancel = () => !saving && router.push('/admin');

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    if (saving) return;
    const found = checkProduct({ name, description, colour: hex, sortOrder, hasImage: !!image });
    if (errors.image && !image) found.image = errors.image; // keep "too large" / "wrong type" rather than "add an image"
    setErrors(found);
    setFormError(undefined);
    if (Object.values(found).some(Boolean)) return;

    setSaving(true);
    let imagePath = image!.url;
    let uploaded: string | null = null;
    if (image!.file) {
      // Straight from the browser to Supabase Storage; the storage rules only accept admins.
      const file = image!.file;
      const path = `${crypto.randomUUID()}.${file.name.split('.').pop()?.toLowerCase()}`;
      const bucket = getBrowserSupabase().storage.from(IMAGE_BUCKET);
      const { error } = await bucket.upload(path, file, { contentType: file.type });
      if (error) {
        setSaving(false);
        return setErrors((x) => ({ ...x, image: "the image didn't upload. try again?" }));
      }
      uploaded = path;
      imagePath = bucket.getPublicUrl(path).data.publicUrl;
    }

    const result = await saveProduct({ id: product?.id, name, description, colour: hex, sortOrder, imagePath });
    if (!result.ok) {
      if (uploaded) await getBrowserSupabase().storage.from(IMAGE_BUCKET).remove([uploaded]);
      setErrors(result.errors ?? {});
      setFormError(result.errors ? undefined : result.message);
      setSaving(false);
      return;
    }
    router.push(`/admin?saved=${result.id}`);
    router.refresh();
  };

  const errorCount = Object.values(errors).filter(Boolean).length;
  const onDrag = (e: DragEvent, on: boolean) => {
    e.preventDefault();
    if (dragging !== on) setDragging(on);
  };

  return (
    <>
      <div className={s.backHead}>
        <Button variant="text" size="sm" icon="arrow-left" onClick={cancel}>
          products
        </Button>
        <h1 className={s.h1}>{product ? `editing ${product.name}.` : 'new flavour. same 0g.'}</h1>
      </div>
      <div className={s.formGrid}>
        <form noValidate onSubmit={save} className={s.form}>
          <div className={s.formFields}>
            <TextField
              label="name"
              id="product-name"
              value={name}
              placeholder="e.g. mint, theoretically"
              onChange={(e) => (setName(e.target.value), clearError('name'))}
              error={errors.name}
              hint="shown on the shop card. lowercase reads best."
              disabled={saving}
            />
            <TextField
              label="one-line description"
              id="product-description"
              value={description}
              placeholder="e.g. Smells faintly of a gym."
              onChange={(e) => (setDescription(e.target.value), clearError('description'))}
              error={errors.description}
              hint={`${description.length}/${MAX_DESCRIPTION} characters`}
              disabled={saving}
            />
            <div className={s.colourRow}>
              <div className={s.field}>
                <label htmlFor="product-colour" className={s.fieldLabel}>
                  colour
                </label>
                <input
                  id="product-colour"
                  type="color"
                  value={colour}
                  onChange={(e) => setColour(e.target.value.toUpperCase())}
                  className={s.colourInput}
                  disabled={saving}
                />
              </div>
              <TextField
                label="hex code"
                id="product-hex"
                value={hex}
                onChange={(e) => {
                  const v = e.target.value.trim();
                  setColour(v && !v.startsWith('#') ? `#${v}` : v);
                }}
                error={errors.colour}
                hint="used for the card and the swatch"
                disabled={saving}
              />
              <TextField
                label="sort order"
                id="product-sort"
                type="number"
                value={sortOrder}
                onChange={(e) => (setSortOrder(e.target.value), clearError('sortOrder'))}
                error={errors.sortOrder}
                hint="1 shows first"
                disabled={saving}
              />
            </div>
            <div className={s.field}>
              <span className={s.fieldLabel}>price</span>
              <div className={s.locked}>
                <Icon name="lock" size={18} />
                free (always)
                <span className={s.lockedNote}>not editable</span>
              </div>
            </div>
            <div className={s.field}>
              <span id="product-image-label" className={s.fieldLabel}>
                pack image
              </span>
              {image ? (
                <div className={s.picked}>
                  <span className={s.pickedArt} style={{ background: tint(colour) }}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- may be an in-browser preview of a not-yet-uploaded file */}
                    <img src={image.url} alt="uploaded pack image" className={s.pickedImg} />
                  </span>
                  <span className={s.pickedInfo}>
                    {image.name}
                    <span className={s.pickedMeta}>{image.meta}</span>
                  </span>
                  <label className={s.replace}>
                    <input type="file" accept={IMAGE_TYPES.join(',')} className={s.fileInput} disabled={saving} onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ''))} />
                    replace
                  </label>
                </div>
              ) : (
                <label
                  aria-labelledby="product-image-label"
                  className={cx(s.drop, dragging && s.dropActive, errors.image && s.dropError)}
                  onDragOver={(e) => onDrag(e, true)}
                  onDragLeave={(e) => onDrag(e, false)}
                  onDrop={(e) => (e.preventDefault(), pick(e.dataTransfer.files[0]))}
                >
                  <input type="file" accept={IMAGE_TYPES.join(',')} className={s.fileInput} disabled={saving} onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ''))} />
                  <Icon name="plus" size={28} />
                  <span className={s.dropText}>
                    drag an image here or <span className={s.browse}>browse</span>
                  </span>
                  <span className={s.dropHint}>png, jpg or webp · up to 2 MB · a cut-out with a transparent background looks best</span>
                </label>
              )}
              {errors.image && (
                <span role="alert" className={s.fieldError}>
                  <Icon name="circle-alert" size={16} />
                  {errors.image}
                </span>
              )}
            </div>
          </div>
          <div className={s.formFoot}>
            {(errorCount > 0 || formError) && (
              <span role="status" className={s.errorCount}>
                {formError ?? (errorCount === 1 ? '1 thing to fix before saving.' : `${errorCount} things to fix before saving.`)}
              </span>
            )}
            <Button variant="outline" disabled={saving} onClick={cancel}>
              cancel
            </Button>
            {saving ? (
              <Button disabled aria-busy="true">
                <span className={s.spin}>
                  <span aria-hidden="true" className={s.spinner} />
                  <span>saving…</span>
                </span>
              </Button>
            ) : (
              <Button type="submit" icon="check">
                save
              </Button>
            )}
          </div>
        </form>

        <aside aria-label="shop card preview" className={s.preview}>
          <div className={s.previewLabel}>
            <span>shop card preview</span>
            <span>updates as you type</span>
          </div>
          <article className={s.card}>
            <div className={s.cardArt} style={{ background: tint(colour) }}>
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element -- same preview image as above
                <img src={image.url} alt="" className={s.cardImg} />
              ) : (
                <span className={s.cardPlaceholder}>pack image goes here</span>
              )}
              <span className={s.cardSticker}>
                <Sticker tone="free" rotate={8}>
                  free
                </Sticker>
              </span>
            </div>
            <div className={s.cardBody}>
              <div className={s.cardTop}>
                <h3 className={cx(s.cardName, !name.trim() && s.cardNameEmpty)}>{name.trim() || 'flavour name'}</h3>
                <span className={s.cardPrice}>£0.00</span>
              </div>
              <p className={s.cardDesc}>{description.trim() || 'your one-line description shows here.'}</p>
              <PreviewCta />
            </div>
          </article>
        </aside>
      </div>
    </>
  );
}
