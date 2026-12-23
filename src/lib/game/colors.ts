import type { CardDef, ColorId } from './types';
import { COLOR_IDS } from './types';
import { CARD_MAP, getCard } from './registry';

// ============================================================
// Colors (Phase 5) — Flame, Wilds, Umbral, Astral, Radiant.
//
// The five colors define deck legality: a card is legal in a deck
// when it shares AT LEAST ONE color with the deck's Sovereign
// (partial matches allowed). Neutral/colorless cards carry no
// color and are legal in every deck. Essence is colorless — there
// is no colored mana. This module owns:
//   - color metadata (names, display colors)
//   - card → colors derivation (single- and multi-color)
//   - Sovereign → colors mapping (the deck's permitted colors)
//   - shared color matching helpers
// ============================================================

export { COLOR_IDS };

export interface ColorMeta {
  id: ColorId;
  /** Short color name used in the deckbuilder ("Flame / Astral"). */
  name: string;
  /** Refined display color (higher contrast than the domain base color). */
  color: string;
  /** Lighter tint for text on dark backgrounds. */
  soft: string;
  /** Darker shade for gradient depths. */
  deep: string;
}

export const COLOR_META: Record<ColorId, ColorMeta> = {
  flame: { id: 'flame', name: 'Flame', color: '#ff8a5c', soft: '#ffb08a', deep: '#5a2412' },
  wilds: { id: 'wilds', name: 'Wilds', color: '#7ddc8a', soft: '#aef0b6', deep: '#123a1e' },
  umbral: { id: 'umbral', name: 'Umbral', color: '#b9a5f0', soft: '#d4c6ff', deep: '#2c2350' },
  astral: { id: 'astral', name: 'Astral', color: '#8fd8e8', soft: '#bdeaf4', deep: '#123642' },
  radiant: { id: 'radiant', name: 'Radiant', color: '#ffd76e', soft: '#ffe9a8', deep: '#4a3a12' },
};

export const COLOR_NAME: Record<ColorId, string> = Object.fromEntries(
  COLOR_IDS.map((id) => [id, COLOR_META[id].name]),
) as Record<ColorId, string>;

export function isColorId(v: unknown): v is ColorId {
  return typeof v === 'string' && (COLOR_IDS as readonly string[]).includes(v);
}

// ------------------------------------------------------------
// Card colors
// ------------------------------------------------------------

/**
 * The complete color set of a card: `colors` when declared
 * (multicolor cards), otherwise derived from the domain. Neutral
 * cards are colorless (empty array) — legal in every deck.
 */
export function colorsOfCard(def: CardDef): ColorId[] {
  if (def.colors && def.colors.length > 0) {
    return def.colors.filter(isColorId);
  }
  return def.domain !== 'neutral' && isColorId(def.domain) ? [def.domain] : [];
}

/**
 * The colors of a Sovereign creature card — the deck's permitted
 * colors. Any creature may be a Sovereign; a Neutral (colorless)
 * Sovereign permits only Neutral cards.
 */
export function colorsOfSovereign(cardId: string): ColorId[] {
  const def = CARD_MAP[cardId];
  return def ? colorsOfCard(def) : [];
}

/** True when the card shares at least one color with the colors — or is colorless. */
export function cardMatchesColors(cardId: string, colors: ReadonlySet<ColorId>): boolean {
  const own = colorsOfCard(getCard(cardId));
  return own.length === 0 || own.some((c) => colors.has(c));
}

/** Human-readable color list, e.g. "Flame / Astral". */
export function colorLabel(colors: readonly ColorId[]): string {
  return colors.length > 0 ? colors.map((c) => COLOR_META[c].name).join(' / ') : 'Colorless';
}
