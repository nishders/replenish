import Image from 'next/image';
import { packSrc, sceneSrc, type Flavour } from '@/components/ds/assets';
import s from './flavour-art.module.css';

const SCENES: Flavour[] = ['vanilla', 'chocolate', 'strawberry', 'latte'];

export type ArtSource = { slug?: string | null; image_path?: string | null; colour?: string | null };

// The flavour's colour, washed out towards cream (used behind cut-out pack images).
export const tint = (colour?: string | null) => `color-mix(in oklch, ${colour ?? '#EED5B6'} 40%, #FFFAF3)`;

// The four launch flavours keep their scene photos while they still use their original pack image.
// Anything uploaded in admin shows as a cut-out on the flavour's colour; no image at all shows a placeholder.
function pick({ slug, image_path }: ArtSource): { kind: 'scene' | 'pack' | 'none'; src?: string } {
  const isLaunch = !!slug && (SCENES as string[]).includes(slug);
  if (isLaunch && (!image_path || image_path === packSrc(slug as Flavour))) return { kind: 'scene', src: sceneSrc(slug as Flavour) };
  if (image_path) return { kind: 'pack', src: image_path };
  return { kind: 'none' };
}

type Props = { art: ArtSource; alt: string; sizes: string; className?: string; width?: number; height?: number };

// `className` sets the box (size, border, radius); this component fills it.
export function FlavourArt({ art, alt, sizes, className, width = 673, height = 841 }: Props) {
  const { kind, src } = pick(art);
  if (kind === 'scene') return <Image src={src!} alt={alt} width={width} height={height} sizes={sizes} className={className} />;
  return (
    <span role="img" aria-label={alt} className={`${className ?? ''} ${s.box}`} style={{ background: tint(art.colour) }}>
      {kind === 'pack' ? <Image src={src!} alt="" fill sizes={sizes} className={s.pack} /> : <span aria-hidden="true" className={s.none}>✶</span>}
    </span>
  );
}
