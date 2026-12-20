import type { DomainId, KeywordId, CardType } from '@/lib/game/types';

// ============================================================
// Design tokens — domain identities, keyword glyphs, type icons.
// Presentation only; the engine remains the source of truth.
// ============================================================

export interface DomainTheme {
  accent: string;
  soft: string;
  mid: string;
  deep: string;
  glow: string;
  /** art sky gradient stops */
  skyTop: string;
  skyMid: string;
  skyLow: string;
  /** silhouette layer colors (far → near) */
  layers: [string, string, string];
  /** ambient particle color */
  mote: string;
  /** celestial body color */
  orb: string;
}

export const DOMAIN_THEMES: Record<DomainId, DomainTheme> = {
  flame: {
    accent: '#e2543e',
    soft: '#ff9d6b',
    mid: '#6e2417',
    deep: '#241008',
    glow: 'rgba(226, 84, 62, 0.45)',
    skyTop: '#1a0b06',
    skyMid: '#4a1a0e',
    skyLow: '#8f2f14',
    layers: ['#54200f', '#38130a', '#1c0a05'],
    mote: '#ffb37a',
    orb: '#ff8a4a',
  },
  wilds: {
    accent: '#58b368',
    soft: '#a4d9a0',
    mid: '#1f5230',
    deep: '#0b1c10',
    glow: 'rgba(88, 179, 104, 0.45)',
    skyTop: '#0a1a10',
    skyMid: '#1d3d22',
    skyLow: '#3f6b35',
    layers: ['#1f4a28', '#14301b', '#0a1c10'],
    mote: '#b8f0b0',
    orb: '#f0e6a0',
  },
  umbral: {
    accent: '#9b8ec4',
    soft: '#c3b8dd',
    mid: '#3b3050',
    deep: '#130f1c',
    glow: 'rgba(155, 142, 196, 0.45)',
    skyTop: '#0c0a14',
    skyMid: '#241d38',
    skyLow: '#40335c',
    layers: ['#33294c', '#241c36', '#140f1f'],
    mote: '#c3b8dd',
    orb: '#dcd2f4',
  },
  astral: {
    accent: '#7fc4c9',
    soft: '#b8e4e8',
    mid: '#1e4d5c',
    deep: '#081a21',
    glow: 'rgba(127, 196, 201, 0.45)',
    skyTop: '#060f16',
    skyMid: '#0c2532',
    skyLow: '#164452',
    layers: ['#123645', '#0b2733', '#061620'],
    mote: '#b8e4e8',
    orb: '#e8f4f6',
  },
  radiant: {
    accent: '#f0d48a',
    soft: '#fbe9bd',
    mid: '#8a6d2f',
    deep: '#1e1709',
    glow: 'rgba(240, 212, 138, 0.45)',
    skyTop: '#191308',
    skyMid: '#3d2f14',
    skyLow: '#75602b',
    layers: ['#5c4920', '#3d2f14', '#20180a'],
    mote: '#fbe9bd',
    orb: '#fff3c8',
  },
  neutral: {
    accent: '#b0a58c',
    soft: '#d6ccb3',
    mid: '#4a443a',
    deep: '#16130e',
    glow: 'rgba(176, 165, 140, 0.4)',
    skyTop: '#101010',
    skyMid: '#2b2925',
    skyLow: '#4d4840',
    layers: ['#3d3a33', '#2b2925', '#181714'],
    mote: '#d6ccb3',
    orb: '#e8e0c8',
  },
};

/** Frame metal gradients per domain (outer frame tint). */
export const FRAME_TINTS: Record<DomainId, { a: string; b: string }> = {
  flame: { a: '#3a1710', b: '#1c0c07' },
  wilds: { a: '#12301c', b: '#0a1a0f' },
  umbral: { a: '#251c38', b: '#120e1c' },
  astral: { a: '#0f2e3a', b: '#07161d' },
  radiant: { a: '#3d3012', b: '#1c1608' },
  neutral: { a: '#33302a', b: '#17150f' },
};

/** Compact keyword glyphs — pips on cards. */
export const KEYWORD_GLYPH: Record<KeywordId, string> = {
  trample: 'TR',
  flying: 'FL',
  reach: 'RE',
  vigilance: 'VI',
  haste: 'HA',
  firstStrike: 'FS',
  lifelink: 'LL',
  deathtouch: 'DT',
  guard: 'GU',
  ward: 'WA',
  challenge: 'CH',
};

/** Type icons drawn in SVG (path data on a 24×24 grid). */
export const TYPE_ICON: Record<CardType, string> = {
  creature:
    'M12 3 C9 3 7 5 7 8 L7 9 C5.5 9 4 10.5 4 12.5 C4 15 6 17 9 17 L9 20 L15 20 L15 17 C18 17 20 15 20 12.5 C20 10.5 18.5 9 17 9 L17 8 C17 5 15 3 12 3 Z',
  temple:
    'M12 3 L20 9 L20 21 L4 21 L4 9 Z M10 21 L10 14 L14 14 L14 21 Z',
  relic:
    'M12 2 L15 9 L22 12 L15 15 L12 22 L9 15 L2 12 L9 9 Z',
  miracle:
    'M12 2 C13 6 16 9 21 10 C16 11 13 14 12 22 C11 14 8 11 3 10 C8 9 11 6 12 2 Z',
  intervention:
    'M13 2 L4 14 L11 14 L10 22 L20 9 L13 9 L13 2 Z',
  ritual:
    'M12 22 C12 17 7 15 7 10 C7 5 10 3 12 2 C11 5 14 7 15 9 C17 12 17 14 17 15 C17 19 14 20 12 22 Z',
};

export const RARITY_CLASS: Record<string, string> = {
  common: 'tcg-rarity-common',
  uncommon: 'tcg-rarity-uncommon',
  rare: 'tcg-rarity-rare',
};

/** Deterministic hash → seed for per-card artwork variation. */
export function seedFromId(id: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Tiny deterministic PRNG (mulberry-style) for artwork variation. */
export function artRand(seed: number): () => number {
  let a = seed || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
