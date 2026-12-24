// ============================================================
// Game parameters — every number here is a playtest hypothesis
// and must stay configurable.
// Core Set (The Five Realms): 39-card decks + 1 Champion,
// single-resource Essence economy, Dawn/Battle/Dusk turn
// structure, opening mulligan at an escalating Health cost.
// ============================================================

export const CFG = {
  /** main-deck size (the Champion is a 40th card selected separately) */
  deckSize: 39,
  /** total construction: 39 main-deck cards + 1 Champion */
  deckTotal: 40,
  startingHand: 5,
  startingHealth: 27,
  /** Essence available before a player's first turn (turn 0 state) */
  startingEssence: 1,
  /** hard cap of the Essence progression table */
  maxEssence: 12,
  maxTemples: 3,
  handLimit: 7,
  maxCopiesPerCard: 3,
  /** opening mulligan: redraws per player; each successive redraw costs
   * MULLIGAN_COSTS[i] Health (escalating — the price of perfection) */
  maxMulligans: 2,
  mulliganCosts: [2, 4] as const,
};

// ------------------------------------------------------------
// Essence progression — maximum available Essence by the
// PLAYER'S OWN turn number. Refreshed at the beginning of each of
// that player's turns; unspent Essence does not carry over. Both
// players progress independently. There are no other resources.
// Fast curve (games converge quickly): +1, +1, then +2 per own
// turn until the hard cap — 1, 2, 3, 5, 7, 9, 11, 12 (turn 8+).
// ------------------------------------------------------------

/** [last turn of the band, maximum Essence in the band] */
export const ESSENCE_CURVE: readonly [number, number][] = [
  [1, 1],
  [2, 2],
  [3, 3],
  [4, 5],
  [5, 7],
  [6, 9],
  [7, 11],
  [Number.POSITIVE_INFINITY, 12],
];

/**
 * Maximum Essence available on the player's own Nth turn.
 * Turn 0 (before a player's first turn) keeps CFG.startingEssence
 * so the non-starting player can respond with cheap Interventions.
 */
export function maxEssenceForTurn(ownTurns: number): number {
  if (ownTurns <= 0) return CFG.startingEssence;
  for (const [lastTurn, max] of ESSENCE_CURVE) {
    if (ownTurns <= lastTurn) return Math.min(max, CFG.maxEssence);
  }
  return CFG.maxEssence;
}

export const VANILLA_BASELINE: { cost: number; atk: number; hp: number }[] = [
  { cost: 1, atk: 1, hp: 2 },
  { cost: 2, atk: 2, hp: 3 },
  { cost: 3, atk: 3, hp: 4 },
  { cost: 4, atk: 4, hp: 5 },
  { cost: 5, atk: 5, hp: 6 },
  { cost: 6, atk: 6, hp: 7 },
  { cost: 7, atk: 7, hp: 8 },
  { cost: 8, atk: 8, hp: 9 },
];
