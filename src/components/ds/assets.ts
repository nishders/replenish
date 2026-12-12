// Design-system asset URLs. Files live in /public (copied from the design system's assets/).

export type Flavour = 'vanilla' | 'chocolate' | 'strawberry' | 'latte';

export const packSrc = (flavour: Flavour) => `/packs/${flavour}.png`;
export const sceneSrc = (flavour: Flavour) => `/packs/${flavour}-scene.png`;

// Lightweight WebP copies of the pack cut-outs (about a tenth of the PNG's size), for places that show the
// image directly rather than through next/image. `small` is for cans shown under ~200px tall.
// The PNG paths above stay as they are: flavours saved in the database point at them.
export const packWebSrc = (flavour: Flavour, small = false) => `/packs/web/${flavour}${small ? '-sm' : ''}.webp`;

export const AVATAR_COUNT = 6;
export const avatarSrc = (n: number) =>
  `/avatars/avatar-${((((n - 1) % AVATAR_COUNT) + AVATAR_COUNT) % AVATAR_COUNT) + 1}.webp`;
