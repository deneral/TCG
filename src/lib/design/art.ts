/** Illustration delivery: `public/art/<cardId>.webp` (800×480, 5:3). Missing files fall back to the procedural domain plate. */
export const ART_WIDTH = 800;
export const ART_HEIGHT = 480;

export function artUrl(cardId: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  return `${base}/art/${cardId}.webp`;
}
