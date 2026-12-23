/** Illustration delivery: `public/art/<cardId>.webp` (800×480, 5:3). Missing files fall back to the procedural domain plate. */
export const ART_WIDTH = 800;
export const ART_HEIGHT = 480;

import { ART_IDS } from './artIndex.generated';

const PRESENT = new Set(ART_IDS);

/** true when a commissioned illustration file exists for this card (avoids requesting missing files) */
export function hasArt(cardId: string): boolean {
  return PRESENT.has(cardId);
}

export function artUrl(cardId: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  return `${base}/art/${cardId}.webp`;
}
