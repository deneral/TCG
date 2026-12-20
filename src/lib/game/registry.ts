import type { CardDef, CardType, DomainDef, DomainId, ExpansionDef } from './types';
import { CFG } from './constants';
import { FLAME_CARDS } from './cards/flame';
import { WILDS_CARDS } from './cards/wilds';
import { UMBRAL_CARDS } from './cards/umbral';
import { ASTRAL_CARDS } from './cards/astral';
import { RADIANT_CARDS } from './cards/radiant';
import { NEUTRAL_CARDS } from './cards/neutral';
import { HYBRID_CARDS } from './cards/hybrids';
import { SOVEREIGNS, SOVEREIGN_MAP } from './cards/sovereigns';
import { CARD_LORE, REGION_MAP, FACTION_MAP, SPECIES_MAP, CHARACTER_MAP, PLANE, speciesFromSubtypes } from './lore';

export { SOVEREIGNS, SOVEREIGN_MAP };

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
  ...HYBRID_CARDS,
];

// merge optional lore metadata onto each card (data only; the engine ignores it)
for (const c of ALL_CARDS) {
  const lore = CARD_LORE[c.id];
  if (lore) Object.assign(c, lore, { species: speciesFromSubtypes(c.subtypes) });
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

export const DOMAIN_OF_SOVEREIGN: Record<string, DomainId> = Object.fromEntries(
  SOVEREIGNS.map((sv) => [sv.id, sv.domain]),
);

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
  const CHOSEN_TARGET_KINDS = new Set([
    'chosen',
    'chosen-creature',
    'chosen-creature-opp',
    'chosen-creature-own',
    'chosen-creature-or-sovereign',
    'chosen-permanent',
    'chosen-permanent-opp',
    'attacking-or-blocking',
    'chosen-attacker',
  ]);

  // --- cards ---
  for (const c of ALL_CARDS) {
    const tag = `${c.id} (${c.name})`;
    if (ids.has(c.id)) errs.push(`Duplicate card id: ${c.id}`);
    ids.add(c.id);
    if (!DOMAIN_MAP[c.domain]) errs.push(`${tag}: unknown domain '${c.domain}'`);
    if (!EXPANSION_MAP[c.expansion]) errs.push(`${tag}: unknown expansion '${c.expansion}'`);
    if (!TYPE_LABEL[c.type]) errs.push(`${tag}: unknown type '${c.type}'`);
    if (!c.name) errs.push(`${tag}: empty name`);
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
    // Phase 3 — hybrid cards
    if (c.secondaryDomain) {
      if (!PRIMARY_DOMAINS.includes(c.secondaryDomain)) {
        errs.push(`${tag}: hybrid secondaryDomain '${c.secondaryDomain}' is not a primary domain`);
      }
      if (c.secondaryDomain === c.domain) errs.push(`${tag}: hybrid secondaryDomain equals its domain`);
      if (c.domain === 'neutral') errs.push(`${tag}: neutral cards cannot be hybrids`);
    }
    // Phase 3 — edicts (Radiant)
    if (c.edict) {
      if (c.type !== 'temple' && c.type !== 'relic') {
        errs.push(`${tag}: edicts must live on Temples or Relics`);
      }
      if (c.edict.oppMinAttackerCost < 1 || c.edict.oppMinAttackerCost > 8) {
        errs.push(`${tag}: edict oppMinAttackerCost out of band (1-8)`);
      }
      if (!c.edict.text) errs.push(`${tag}: edict without text`);
    }
    // Phase 3 — new effect vocabulary bounds
    const allCardEffects: { t: string }[] = [...(c.effects ?? [])];
    for (const tr of c.triggers ?? []) {
      for (const e of tr.effects) allCardEffects.push(e);
      if (tr.costHealth !== undefined && (tr.costHealth < 1 || tr.costHealth > 5)) {
        errs.push(`${tag}: costHealth ${tr.costHealth} out of band (1-5)`);
      }
    }
    for (const ab of c.activated ?? []) {
      for (const e of ab.effects) allCardEffects.push(e);
      if (ab.costHealth !== undefined && (ab.costHealth < 1 || ab.costHealth > 5)) {
        errs.push(`${tag}: costHealth ${ab.costHealth} out of band (1-5)`);
      }
    }
    if (c.ritual?.final) for (const e of c.ritual.final) allCardEffects.push(e);
    for (const e of allCardEffects) {
      if (e.t === 'scry') {
        const n = (e as unknown as { n: number }).n;
        if (n < 1 || n > 4) errs.push(`${tag}: scry n out of band (1-4)`);
      }
      if (e.t === 'shield') {
        const n = (e as unknown as { n: number }).n;
        if (n < 1 || n > 6) errs.push(`${tag}: shield n out of band (1-6)`);
      }
      if (e.t === 'schedule') {
        const sch = e as unknown as { at: string; effects: { t: string; target?: { kind: string } }[]; text: string };
        if (!['nextCreation', 'nextDawn', 'oppNextCreation', 'oppNextDawn'].includes(sch.at)) {
          errs.push(`${tag}: schedule at '${sch.at}' is invalid`);
        }
        if (!sch.effects || sch.effects.length === 0) errs.push(`${tag}: schedule without effects`);
        if (!sch.text) errs.push(`${tag}: schedule without text`);
        for (const inner of sch.effects ?? []) {
          if (inner.target && CHOSEN_TARGET_KINDS.has(inner.target.kind)) {
            errs.push(`${tag}: scheduled effects cannot use chosen targets (targets are captured later)`);
          }
          if (inner.t === 'schedule') errs.push(`${tag}: scheduled effects cannot nest schedules`);
        }
      }
    }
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

  // --- sovereigns ---
  const sovIds = new Set<string>();
  const passiveIds = new Set<string>();
  for (const sv of SOVEREIGNS) {
    const tag = `Sovereign ${sv.id} (${sv.name})`;
    if (sovIds.has(sv.id)) errs.push(`Duplicate Sovereign id: ${sv.id}`);
    sovIds.add(sv.id);
    if (!DOMAIN_MAP[sv.domain]) errs.push(`${tag}: unknown domain '${sv.domain}'`);
    if (sv.domain === 'neutral') errs.push(`${tag}: Sovereign cannot be Neutral`);
    if (sv.health !== CFG.startingHealth) errs.push(`${tag}: Health must match CFG.startingHealth`);
    if (passiveIds.has(sv.passive.id)) errs.push(`Duplicate passive id: ${sv.passive.id}`);
    passiveIds.add(sv.passive.id);
    if (!sv.passive.name || !sv.passive.text) errs.push(`${tag}: passive missing name/text`);
    if (sv.passive.effects.length === 0) errs.push(`${tag}: passive without effects`);
    if (sv.power.effects.length === 0) errs.push(`${tag}: Ascendant Power without effects`);
    if (sv.power.echoCost < 1) errs.push(`${tag}: Ascendant Power must cost Echoes`);
    if (!sv.power.name || !sv.power.text) errs.push(`${tag}: power missing name/text`);
  }

  // --- domains / playability ---
  for (const d of PRIMARY_DOMAINS) {
    const n = ALL_CARDS.filter((c) => c.domain === d).length;
    if (n < CFG.minDomainCards) {
      errs.push(`Domain '${d}' has only ${n} cards (< ${CFG.minDomainCards}) — not deckbuilding-viable`);
    }
    const sov = SOVEREIGNS.filter((sv) => sv.domain === d);
    if (sov.length === 0) errs.push(`Domain '${d}' has no Sovereign`);
  }
  for (const sv of SOVEREIGNS) {
    if (!PRIMARY_DOMAINS.includes(sv.domain)) errs.push(`${sv.id}: domain must be a primary domain`);
  }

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
