import type { CardDef, CardType, DomainDef, DomainId, ExpansionDef } from './types';
import { COLOR_IDS } from './types';
import { FLAME_CARDS } from './cards/flame';
import { WILDS_CARDS } from './cards/wilds';
import { UMBRAL_CARDS } from './cards/umbral';
import { ASTRAL_CARDS } from './cards/astral';
import { RADIANT_CARDS } from './cards/radiant';
import { NEUTRAL_CARDS } from './cards/neutral';
import { MULTICOLOR_CARDS } from './cards/multicolor';
import { CARD_LORE, FLAVOR, REGION_MAP, FACTION_MAP, SPECIES_MAP, CHARACTER_MAP, PLANE, speciesFromSubtypes } from './lore';

// ============================================================
// Content registry — cards, Sovereigns, domains and expansions
// are pure data. Tests and reports discover content through
// these registries, so new content is covered automatically.
// ============================================================

export const ALL_CARDS: CardDef[] = [
  ...FLAME_CARDS,
  ...WILDS_CARDS,
  ...UMBRAL_CARDS,
  ...ASTRAL_CARDS,
  ...RADIANT_CARDS,
  ...NEUTRAL_CARDS,
  ...MULTICOLOR_CARDS,
];

// ------------------------------------------------------------
// Sovereigns (Phase 5) — any creature card may be selected as a
// deck's Sovereign. This registry exposes the eligible pool.
// ------------------------------------------------------------

/** Every creature card eligible for selection as a Sovereign. */
export const SOVEREIGN_CANDIDATES: CardDef[] = ALL_CARDS.filter((c) => c.type === 'creature');

export function isSovereignCandidate(cardId: string): boolean {
  const c = CARD_MAP[cardId];
  return !!c && c.type === 'creature';
}

// merge optional lore metadata onto each card (data only; the engine ignores it)
for (const c of ALL_CARDS) {
  const lore = CARD_LORE[c.id];
  if (lore) Object.assign(c, lore, { species: speciesFromSubtypes(c.subtypes) });
  if (!c.flavor && FLAVOR[c.id]) c.flavor = FLAVOR[c.id];
}

/** Token pseudo-cards (not part of the deckbuilding pool). */
export const TOKEN_CARDS: CardDef[] = [
  { id: 'TKN-SPIRIT', name: 'Spirit', type: 'creature', domain: 'neutral', subtypes: ['Spirit'], expansion: 'core', essence: 0, atk: 1, hp: 1, rarity: 'common', text: '' },
  { id: 'TKN-AMBUSH', name: 'Ambush Beast', type: 'creature', domain: 'neutral', subtypes: ['Beast'], expansion: 'core', essence: 0, atk: 2, hp: 2, rarity: 'common', text: '' },
  { id: 'TKN-FORGED', name: 'Forged Colossus', type: 'creature', domain: 'neutral', subtypes: ['Construct'], expansion: 'core', essence: 0, atk: 4, hp: 4, rarity: 'common', text: '' },
  { id: 'TKN-TREANT', name: 'Grown Treant', type: 'creature', domain: 'neutral', subtypes: ['Plant', 'Titan'], expansion: 'core', essence: 0, atk: 5, hp: 5, rarity: 'common', text: '' },
];

export const CARD_MAP: Record<string, CardDef> = Object.fromEntries(
  [...ALL_CARDS, ...TOKEN_CARDS].map((c) => [c.id, c]),
);

export function getCard(id: string): CardDef {
  const c = CARD_MAP[id];
  if (!c) throw new Error(`Unknown card id: ${id}`);
  return c;
}

// ------------------------------------------------------------
// Domains (data-driven world structure)
// ------------------------------------------------------------

export const DOMAINS: DomainDef[] = [
  {
    id: 'flame',
    name: 'Dominion of Flame',
    tagline: 'Aggression, destruction and combat superiority',
    mechanics: ['Direct damage', 'Explosive effects', 'Temporary power increases'],
    color: '#e2543e',
    sigil: 'flame',
  },
  {
    id: 'wilds',
    name: 'Wilds of the Eternal',
    tagline: 'Growth, swarms and overwhelming board presence',
    mechanics: ['Creature development', 'Tokens', 'Regeneration', 'Transformation'],
    color: '#58b368',
    sigil: 'wilds',
  },
  {
    id: 'umbral',
    name: 'The Umbral Court',
    tagline: 'Death, sacrifice and the long game of attrition',
    mechanics: ['Sacrifice', 'Recursion', 'Graveyard manipulation', 'Resource from destruction'],
    color: '#9b8ec4',
    sigil: 'umbral',
  },
  {
    id: 'astral',
    name: 'The Astral Conclave',
    tagline: 'Spellcraft, foresight and control of the stack',
    mechanics: ['Spellcasting rewards', 'Card manipulation', 'Tactical reactions', 'Echo manipulation'],
    color: '#7fc4c9',
    sigil: 'astral',
  },
  {
    id: 'radiant',
    name: 'The Radiant Order',
    tagline: 'Protection, resilience and coordinated armies',
    mechanics: ['Protection', 'Healing', 'Defensive mechanics', 'Battlefield support'],
    color: '#f0d48a',
    sigil: 'radiant',
  },
  {
    id: 'neutral',
    name: 'Neutral',
    tagline: 'Mercenaries, artifacts and beings of no single domain',
    mechanics: ['Domainless cards playable in any deck'],
    color: '#b0a58c',
    sigil: 'neutral',
  },
];

export const DOMAIN_MAP: Record<DomainId, DomainDef> = Object.fromEntries(
  DOMAINS.map((d) => [d.id, d]),
) as Record<DomainId, DomainDef>;

export const PRIMARY_DOMAINS: DomainId[] = ['flame', 'wilds', 'umbral', 'astral', 'radiant'];

export const DOMAIN_LABEL: Record<DomainId, string> = Object.fromEntries(
  DOMAINS.map((d) => [d.id, d.name]),
) as Record<DomainId, string>;

// ------------------------------------------------------------
// Expansions (worldbuilding structure — no engine dependency)
// ------------------------------------------------------------

export const EXPANSIONS: ExpansionDef[] = [
  {
    id: 'core',
    name: 'The Shattered Realms',
    description:
      'The world after the cataclysm: five domains, the foundational Sovereigns and the core civilizations.',
    available: true,
  },
  {
    id: 'hollowgreen',
    name: 'The Hollowgreen',
    description:
      'An ancient forest that changes its nature over generations — faeries, predatory beasts and living vegetation. Themes: swarms, transformation, ambush, regeneration.',
    available: false,
  },
  {
    id: 'drowned',
    name: 'The Drowned Empire',
    description:
      'A civilization buried beneath an endless ocean. Themes: resource manipulation, delayed effects, relics, control.',
    available: false,
  },
  {
    id: 'iron-dominion',
    name: 'The Iron Dominion',
    description:
      'Militaristic artificers and mechanical monsters. Themes: equipment, constructs, armor, persistent battlefield effects.',
    available: false,
  },
  {
    id: 'astral-expanse',
    name: 'The Astral Expanse',
    description:
      'Cosmic entities manipulating reality beyond the known world. Themes: spell interactions, echo manipulation, copying, alternate costs.',
    available: false,
  },
];

export const EXPANSION_MAP: Record<string, ExpansionDef> = Object.fromEntries(
  EXPANSIONS.map((e) => [e.id, e]),
);

export const TYPE_LABEL: Record<CardType, string> = {
  creature: 'Creature',
  temple: 'Temple',
  relic: 'Relic',
  miracle: 'Miracle',
  intervention: 'Intervention',
  ritual: 'Ritual',
};

export function countByType(domain: DomainId): Record<CardType, number> {
  const out: Record<CardType, number> = {
    creature: 0,
    temple: 0,
    relic: 0,
    miracle: 0,
    intervention: 0,
    ritual: 0,
  };
  for (const c of ALL_CARDS) if (c.domain === domain) out[c.type]++;
  return out;
}

// ------------------------------------------------------------
// Content validation — every registered card, Sovereign, domain
// and expansion is checked. Invalid definitions produce
// descriptive errors (no silent breakage). Runs lazily once per
// process; tests assert a clean result.
// ------------------------------------------------------------

export function contentErrors(): string[] {
  const errs: string[] = [];
  const ids = new Set<string>();

  // --- cards ---
  for (const c of ALL_CARDS) {
    const tag = `${c.id} (${c.name})`;
    if (ids.has(c.id)) errs.push(`Duplicate card id: ${c.id}`);
    ids.add(c.id);
    if (!DOMAIN_MAP[c.domain]) errs.push(`${tag}: unknown domain '${c.domain}'`);
    if (!EXPANSION_MAP[c.expansion]) errs.push(`${tag}: unknown expansion '${c.expansion}'`);
    if (!TYPE_LABEL[c.type]) errs.push(`${tag}: unknown type '${c.type}'`);
    if (!c.name) errs.push(`${tag}: empty name`);
    // colors (Phase 5): optional multicolor declaration; every id must be a
    // valid color, duplicates are rejected, and Neutral cards stay colorless
    if (c.colors) {
      if (c.colors.length === 0) errs.push(`${tag}: colors must not be empty when present`);
      for (const id of c.colors) {
        if (!(COLOR_IDS as readonly string[]).includes(id)) {
          errs.push(`${tag}: unknown color '${id}'`);
        }
      }
      if (new Set(c.colors).size !== c.colors.length) errs.push(`${tag}: duplicate colors`);
      if (c.domain === 'neutral' && c.colors.length > 0) {
        errs.push(`${tag}: Neutral cards cannot declare colors`);
      }
    }
    // lore metadata: every card has a plane, region, faction and art brief; references must resolve
    if (c.plane !== PLANE.id) errs.push(`${tag}: missing or wrong plane '${c.plane}'`);
    if (!c.region || !REGION_MAP[c.region]) errs.push(`${tag}: unknown region '${c.region}'`);
    if (!c.faction || !FACTION_MAP[c.faction]) errs.push(`${tag}: unknown faction '${c.faction}'`);
    if (c.species && !SPECIES_MAP[c.species]) errs.push(`${tag}: unknown species '${c.species}'`);
    if (c.character && !CHARACTER_MAP[c.character]) errs.push(`${tag}: unknown character '${c.character}'`);
    if (!c.art || c.art.length < 30) errs.push(`${tag}: missing illustration brief`);
    if (c.essence < 0 || c.essence > 10) errs.push(`${tag}: Essence cost ${c.essence} out of band`);
    if (c.type === 'creature') {
      if (!c.atk || c.atk <= 0) errs.push(`${tag}: creature must have positive Attack`);
      if (!c.hp || c.hp <= 0) errs.push(`${tag}: creature must have positive Health`);
      if (c.essence < 1) errs.push(`${tag}: creature must cost at least 1 Essence`);
      if (c.essence > 8) errs.push(`${tag}: creature cost above the 8-Essence band`);
    } else if (c.type === 'miracle' || c.type === 'intervention') {
      if (!c.effects || c.effects.length === 0) errs.push(`${tag}: spell without effects`);
    } else {
      // temple / relic / ritual
      if (c.essence < 1) errs.push(`${tag}: permanent must cost at least 1 Essence`);
    }
    if (c.equipment && c.type !== 'relic') errs.push(`${tag}: equipment must be a Relic`);
    if (c.type === 'ritual' && !c.ritual) errs.push(`${tag}: ritual card without ritual spec`);
    if (c.ritual && c.type !== 'ritual' && !c.triggers) {
      errs.push(`${tag}: ritual spec on a non-ritual card without triggers`);
    }
    if (c.ritual?.interval && c.ritual.model !== 'countdown') {
      errs.push(`${tag}: only countdown rituals may have an interval`);
    }
    for (const t of c.triggers ?? []) {
      if (t.event === 'blocked' && t.effects.some((e) => 'target' in e && e.target?.kind === 'chosen')) {
        errs.push(`${tag}: 'blocked' triggers cannot use chosen targets (captured at block time)`);
      }
    }
    // token effects must reference a known token
    for (const eff of c.effects ?? []) {
      if (eff.t === 'token' && eff.token && !CARD_MAP[eff.token]) {
        errs.push(`${tag}: unknown token id '${eff.token}'`);
      }
    }
    for (const tr of c.triggers ?? []) {
      for (const eff of tr.effects) {
        if (eff.t === 'token' && eff.token && !CARD_MAP[eff.token]) {
          errs.push(`${tag}: unknown token id '${eff.token}' (trigger)`);
        }
      }
    }
  }

  // tokens themselves
  for (const t of TOKEN_CARDS) {
    if (ids.has(t.id)) errs.push(`Token id collides with a card id: ${t.id}`);
    if (t.essence !== 0) errs.push(`Token ${t.id} must have zero Essence cost`);
  }

  // --- domains / Sovereign viability (Phase 5) ---
  for (const d of PRIMARY_DOMAINS) {
    const creatures = ALL_CARDS.filter((c) => c.domain === d && c.type === 'creature').length;
    if (creatures < 1) errs.push(`Domain '${d}' has no creatures — no Sovereign candidates`);
  }
  if (SOVEREIGN_CANDIDATES.length === 0) errs.push('No creature cards: the Sovereign pool is empty');

  return errs;
}

let validated = false;
let validationError: Error | null = null;

/** Lazily validate all registered content exactly once per process. */
export function validateRegistryOnce(): void {
  if (validated) return;
  validated = true;
  const errs = contentErrors();
  if (errs.length > 0) {
    validationError = new Error(`Content validation failed (${errs.length} errors):\n- ${errs.join('\n- ')}`);
    throw validationError;
  }
}
