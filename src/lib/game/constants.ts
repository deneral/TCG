// ============================================================
// Game parameters — every number here is a playtest hypothesis
// and must stay configurable.
// ============================================================

export const CFG = {
  deckSize: 40,
  startingHand: 5,
  startingHealth: 25,
  startingEssence: 1,
  maxEssence: 10,
  maxEchoes: 6,
  maxEchoGenPerTurn: 2,
  maxTemples: 3,
  handLimit: 7,
  maxCopiesPerCard: 3,
  minDomainCards: 24,
  maxSecondaryCards: 12,
  maxNeutralCards: 16,
  powerEchoCost: 4,
  powerOncePerTurn: true,
  /** Latecomer's Advantage: the player who does not take the first turn has +N max Essence through their first K Dawns
   *  (measured: first-player win rate 62.8% -> ~50%, docs/BALANCE_CHANGELOG.md Phase 1). Set bonus to 0 to disable. */
  secondPlayerEssenceBonus: 1,
  secondPlayerEssenceTurns: 3,
};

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
