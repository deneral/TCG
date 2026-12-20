import { getCard, SOVEREIGN_MAP, DOMAIN_OF_SOVEREIGN, PRIMARY_DOMAINS } from './registry';
import type { DomainId, PlayerId } from './types';
import { CFG } from './constants';

// ============================================================
// Phase 3 — deck construction & two-domain validation.
//
// Rules (docs/PHASE3_DECKBUILDING.md):
//   - Exactly 1 Sovereign; its domain is the PRIMARY domain.
//   - Optional, explicit SECONDARY domain (one other domain).
//   - Exactly 40 cards; >= 24 primary; <= 12 secondary; <= 16 neutral.
//   - At most 2 distinct non-neutral domains in the deck.
//   - Max 3 copies of a card, 1 if legendary.
//   - Hybrid cards (domain + secondaryDomain) are legal only when the
//     deck's domain pair is exactly the card's domain pair (either
//     order) and always count toward the PRIMARY quota.
//
// The 15 archetype decks (A–O) and 10 dual-domain showcase decks
// (X1–X10) live here; descriptions in docs/PHASE3_ARCHETYPES.md.
// ============================================================

export interface TestDeck {
  id: string;
  name: string;
  sovereign: string;
  /** optional secondary domain — absent for mono-domain decks */
  secondary?: DomainId;
  archetype: string;
  description: string;
  list: [string, number][]; // [cardId, copies]
}

export function expandDeck(deck: TestDeck): string[] {
  const out: string[] = [];
  for (const [cardId, n] of deck.list) {
    for (let i = 0; i < n; i++) out.push(cardId);
  }
  return out;
}

// ------------------------------------------------------------
// Deck construction validation (two-domain system)
// ------------------------------------------------------------

export interface DeckValidation {
  ok: boolean;
  errors: string[];
  counts: {
    total: number;
    primary: number;
    secondary: number;
    neutral: number;
    hybrid: number;
    curve: Record<string, number>;
  };
}

/** A card's domain pair if it is a hybrid, else null. */
export function hybridPair(def: { domain: DomainId; secondaryDomain?: DomainId }): [DomainId, DomainId] | null {
  return def.secondaryDomain ? [def.domain, def.secondaryDomain] : null;
}

/** Is this card legal in a deck with the given primary (+ optional secondary) domain? */
export function cardLegalInDeck(
  def: { domain: DomainId; secondaryDomain?: DomainId; name?: string },
  primary: DomainId,
  secondary: DomainId | undefined,
): { legal: boolean; reason?: string } {
  const pair = hybridPair(def);
  if (pair) {
    // hybrid: requires BOTH of its domains to be the deck's domains
    const deckPair: [DomainId | undefined, DomainId | undefined] = [primary, secondary];
    const hasA = deckPair.includes(pair[0]);
    const hasB = deckPair.includes(pair[1]);
    if (!hasA || !hasB) {
      return {
        legal: false,
        reason: `Hybrid card requires both ${pair[0]} and ${pair[1]} as deck domains`,
      };
    }
    return { legal: true };
  }
  if (def.domain === 'neutral') return { legal: true };
  if (def.domain === primary) return { legal: true };
  if (secondary !== undefined && def.domain === secondary) return { legal: true };
  return { legal: false, reason: `${def.name ?? 'This card'} belongs to another domain (${def.domain})` };
}

export function validateDeck(
  cardIds: string[],
  sovereignId: string,
  secondaryDomain?: DomainId,
): DeckValidation {
  const errors: string[] = [];
  const sov = SOVEREIGN_MAP[sovereignId];
  if (!sov) errors.push('Exactly one Sovereign must be selected');
  const primary = DOMAIN_OF_SOVEREIGN[sovereignId];
  if (secondaryDomain !== undefined) {
    if (!PRIMARY_DOMAINS.includes(secondaryDomain)) {
      errors.push('Secondary domain must be one of the five domains');
    } else if (sov && secondaryDomain === primary) {
      errors.push('Secondary domain must differ from the primary domain');
    }
  }
  const counts = new Map<string, number>();
  let primaryCount = 0;
  let secondaryCount = 0;
  let neutralCount = 0;
  let hybridCount = 0;
  const seenDomains = new Set<DomainId>();
  const curve: Record<string, number> = {};
  for (const id of cardIds) {
    let def;
    try {
      def = getCard(id);
    } catch {
      errors.push(`Unknown card id: ${id}`);
      continue;
    }
    counts.set(id, (counts.get(id) ?? 0) + 1);
    const v = cardLegalInDeck(def, primary, secondaryDomain);
    if (!v.legal) {
      errors.push(v.reason ?? `${def.name} is not legal in this deck`);
      continue;
    }
    const pair = hybridPair(def);
    if (pair) {
      // hybrids always count toward the primary quota (explicit, consistent rule)
      primaryCount++;
      hybridCount++;
      seenDomains.add(pair[0]);
      seenDomains.add(pair[1]);
    } else if (def.domain === 'neutral') {
      neutralCount++;
    } else if (def.domain === primary) {
      primaryCount++;
      seenDomains.add(def.domain);
    } else {
      secondaryCount++;
      seenDomains.add(def.domain);
    }
    const bucket = def.essence >= 6 ? '6+' : String(def.essence);
    curve[bucket] = (curve[bucket] ?? 0) + 1;
  }
  if (cardIds.length !== CFG.deckSize) {
    errors.push(`Deck must contain exactly ${CFG.deckSize} cards (has ${cardIds.length})`);
  }
  for (const [id, n] of counts) {
    const def = getCard(id);
    if (def.legendary && n > 1) errors.push(`Legendary ${def.name} allows only 1 copy (has ${n})`);
    else if (n > CFG.maxCopiesPerCard) errors.push(`${def.name} allows only ${CFG.maxCopiesPerCard} copies (has ${n})`);
  }
  if (sov && primaryCount < CFG.minDomainCards) {
    errors.push(`At least ${CFG.minDomainCards} primary-domain cards required (has ${primaryCount})`);
  }
  if (secondaryCount > CFG.maxSecondaryCards) {
    errors.push(`At most ${CFG.maxSecondaryCards} secondary-domain cards allowed (has ${secondaryCount})`);
  }
  if (neutralCount > CFG.maxNeutralCards) {
    errors.push(`At most ${CFG.maxNeutralCards} neutral cards allowed (has ${neutralCount})`);
  }
  if (seenDomains.size > 2) {
    errors.push(`At most 2 distinct non-neutral domains allowed (has ${[...seenDomains].join(', ')})`);
  }
  return {
    ok: errors.length === 0,
    errors,
    counts: { total: cardIds.length, primary: primaryCount, secondary: secondaryCount, neutral: neutralCount, hybrid: hybridCount, curve },
  };
}

/** Human player id for a game (0 by default). */
export function humanPlayerDefault(): PlayerId {
  return 0;
}

// The 25 test decks (15 archetype decks A–O + 10 dual-domain decks
// X1–X10) live in archetypes.ts next to their strategic metadata.
// Re-exported here so deck tooling keeps a single import site.
export { TEST_DECKS, ARCHETYPES, COMBINATIONS, ARCHETYPE_MAP, archetypeOfDeck, archetypesOfDomain } from './archetypes';
export type { ArchetypeDef, CombinationDef } from './archetypes';
