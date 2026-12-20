// ------------------------------------------------------------
// Design tokens — single source of truth for domain palettes,
// rarity treatments, type, spacing and motion. UI, VFX and audio
// read from here; src/app/tokens.css mirrors the colors as CSS
// variables (a test keeps the two in sync).
// ------------------------------------------------------------

export type DomainKey = 'flame' | 'wilds' | 'umbral' | 'astral' | 'radiant' | 'neutral';

export interface DomainTokens {
  /** deepest background of a board or card back */
  base: string;
  /** card/panel surface */
  surface: string;
  /** frame metal / border */
  frame: string;
  /** primary accent (icons, highlights, selection) */
  accent: string;
  /** secondary material color */
  material: string;
  /** glow used for selection and light VFX (always paired with alpha) */
  glow: string;
  /** body text placed on `surface` */
  text: string;
  /** particle palette for VFX (3 colors, dark to bright) */
  particles: [string, string, string];
}

export const DOMAIN_TOKENS: Record<DomainKey, DomainTokens> = {
  flame: {
    base: '#1a0a08', surface: '#2b110d', frame: '#8a2f1f', accent: '#e2543e',
    material: '#6e5a50', glow: '#ff9a3c', text: '#f5e6d6', particles: ['#8a2f1f', '#e2543e', '#ffb35c'],
  },
  wilds: {
    base: '#0a140c', surface: '#12261a', frame: '#3b6b3f', accent: '#58b368',
    material: '#7a5c3a', glow: '#b6e07a', text: '#e6efdb', particles: ['#2f5a34', '#58b368', '#cfe58a'],
  },
  umbral: {
    base: '#0d0a14', surface: '#1a1426', frame: '#5d5282', accent: '#9b8ec4',
    material: '#b9bcc8', glow: '#7fe0c8', text: '#e8e4f0', particles: ['#3a2f5a', '#9b8ec4', '#bff5e8'],
  },
  astral: {
    base: '#070d1a', surface: '#0f1b32', frame: '#3a5a8a', accent: '#7fc4c9',
    material: '#c8d4e0', glow: '#9fe8ff', text: '#e0ecf5', particles: ['#2a4a7a', '#7fc4c9', '#d8f6ff'],
  },
  radiant: {
    base: '#14100a', surface: '#251c0f', frame: '#a8873a', accent: '#f0d48a',
    material: '#f4ecd8', glow: '#ffe9a8', text: '#f8f1de', particles: ['#a8873a', '#f0d48a', '#fff6d8'],
  },
  neutral: {
    base: '#141110', surface: '#1e1a16', frame: '#7a6340', accent: '#b0a58c',
    material: '#a8773e', glow: '#d8c9a0', text: '#e8dcc0', particles: ['#5c5240', '#b0a58c', '#e8dcc0'],
  },
};

export type RarityKey = 'common' | 'uncommon' | 'rare' | 'legendary';

/** card-frame emphasis per rarity; legendary is applied to Avatars and other mythic cards */
export const RARITY_TOKENS: Record<RarityKey, { gem: string; border: number; foil: boolean; label: string }> = {
  common: { gem: '#b8b09a', border: 2, foil: false, label: 'Common' },
  uncommon: { gem: '#6fb7c4', border: 2, foil: false, label: 'Uncommon' },
  rare: { gem: '#d4af37', border: 3, foil: false, label: 'Rare' },
  legendary: { gem: '#f1d98a', border: 4, foil: true, label: 'Legendary' },
};

export const TYPE_TOKENS = {
  /** self-hosted via @fontsource in Phase 3; fallbacks are always listed */
  display: '"Cinzel", "Palatino Linotype", "Book Antiqua", Georgia, serif',
  rules: '"Source Serif 4", "Palatino Linotype", Georgia, serif',
  ui: '"Inter", ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  /** type scale in px at 1x iPad landscape; rules text never below 12 */
  scale: { cardName: 15, cardRules: 12, cardStat: 20, cardCost: 18, label: 12, body: 16, title: 28, hero: 44 },
} as const;

export const SPACE_TOKENS = {
  /** 4px base grid */
  unit: 4,
  steps: [0, 4, 8, 12, 16, 24, 32, 48, 64],
  /** minimum touch target (Apple HIG) */
  touch: 44,
  radius: { card: 10, panel: 12, button: 8, chip: 999 },
} as const;

export const MOTION_TOKENS = {
  /** durations in ms; reduced-motion collapses these to `reduced` */
  fast: 120, base: 220, slow: 420, cinematic: 900, reduced: 0,
  easing: { out: 'cubic-bezier(0.22, 1, 0.36, 1)', inOut: 'cubic-bezier(0.65, 0, 0.35, 1)' },
} as const;

// ---- helpers used by tests and by VFX ----

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function luminance(hex: string): number {
  const h = hex.replace('#', '');
  const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

/** WCAG 2.x contrast ratio between two #rrggbb colors */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
