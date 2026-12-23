// ============================================================
// Echoes of Eternity — core type definitions
// All numerical balance values live in constants.ts (configurable).
// Terminology: Essence (the single resource), Sovereign (player
// identity — any creature card commanding from the Sovereign zone).
//
// Phase 5 rules (docs/PHASE5_IMPLEMENTATION_REPORT.md):
//  - Decks are exactly 39 main-deck cards + 1 Sovereign creature.
//  - A card is legal when it shares at least one color with the
//    Sovereign (Neutral/colorless cards are legal everywhere).
//  - Essence is the only resource; there are no Echoes.
// ============================================================

export type PlayerId = 0 | 1;

/** The five primary domains + neutral (data-driven, see registry.ts). */
export type DomainId = 'flame' | 'wilds' | 'umbral' | 'astral' | 'radiant' | 'neutral';

/**
 * The five colors. Every card carries one or more of them (see
 * `colorsOfCard` in colors.ts); a card is legal in a deck when it
 * shares at least one color with the deck's Sovereign. Neutral
 * (colorless) cards carry no color and are legal in every deck.
 */
export type ColorId = 'flame' | 'wilds' | 'umbral' | 'astral' | 'radiant';

/** Stable display/serialization order of the five colors. */
export const COLOR_IDS: readonly ColorId[] = ['flame', 'wilds', 'umbral', 'astral', 'radiant'];

export type CardType =
  | 'creature'
  | 'temple'
  | 'relic'
  | 'miracle'
  | 'intervention'
  | 'ritual';

export type KeywordId =
  | 'trample'
  | 'flying'
  | 'reach'
  | 'vigilance'
  | 'haste'
  | 'firstStrike'
  | 'lifelink'
  | 'deathtouch'
  | 'guard'
  | 'ward';

/** Ward X carries a value; others are flags. */
export interface Keyword {
  id: KeywordId;
  x?: number;
}

export const KEYWORD_TEXT: Record<KeywordId, string> = {
  trample: 'Trample — excess combat damage passes through blockers to the defending Sovereign.',
  flying: 'Flying — can only be blocked by Flying or Reach creatures.',
  reach: 'Reach — can block Flying creatures.',
  vigilance: 'Vigilance — does not exhaust when attacking.',
  haste: 'Haste — can attack and use exhaustion abilities the turn it enters play.',
  firstStrike: 'First Strike — deals combat damage before creatures without First Strike.',
  lifelink: 'Lifelink — combat damage dealt by this creature also heals its controller.',
  deathtouch: 'Deathtouch — any positive combat damage dealt to a creature destroys it.',
  guard: 'Guard — opponents must attack this creature if able, before other legal targets.',
  ward: 'Ward — opponents must pay X Essence when targeting this permanent with a spell or ability.',
};

// ------------------------------------------------------------
// Domains & expansions (data-driven world structure)
// ------------------------------------------------------------

export interface DomainDef {
  id: DomainId;
  name: string;
  tagline: string;
  mechanics: string[];
  /** UI accent color per domain (shared design system) */
  color: string;
  sigil: 'flame' | 'wilds' | 'umbral' | 'astral' | 'radiant' | 'neutral';
}

export interface ExpansionDef {
  id: string; // stable identifier ('core', 'hollowgreen', ...)
  name: string;
  description: string;
  /** whether the expansion currently has cards implemented */
  available: boolean;
}

// ------------------------------------------------------------
// Targets
// ------------------------------------------------------------

/** What a spell/ability/trigger may select. 'chosen-*' targets need player selection. */
export type TargetKind =
  | 'none'
  | 'self'
  | 'chosen-creature' // any creature on the battlefield
  | 'chosen-creature-opp'
  | 'chosen-creature-own'
  | 'chosen-creature-or-sovereign' // creature or a player's Sovereign
  | 'attacking-or-blocking'
  | 'chosen-attacker'
  | 'chosen-permanent-opp' // temple / relic / ritual of an opponent
  | 'chosen-permanent' // any temple / relic / ritual
  | 'event' // the creature that caused a trigger (captured at trigger time)
  | 'chosen' // the uid(s) chosen when this spell/ability was put on the stack
  | 'opp-sovereign'
  | 'self-sovereign';

export interface TargetSpec {
  kind: TargetKind;
  /** Optional legality filters (creature Essence cost etc.) */
  maxEssenceCost?: number;
  minEssenceCost?: number;
  /** Restrict to permanents with at least some marked damage etc. */
  damaged?: boolean;
}

// ------------------------------------------------------------
// Effects — the reusable mechanic vocabulary (data-driven cards)
// ------------------------------------------------------------

export type Dur = 'dawn' | 'perm';

export type Effect =
  | { t: 'damage'; n: number; target: TargetSpec }
  | { t: 'damageSovereign'; n: number; who: 'opp' | 'self' }
  | { t: 'damageAllCreatures'; n: number; who: 'opp' | 'all' }
  | { t: 'buff'; atk?: number; hp?: number; target: TargetSpec; dur: Dur }
  | { t: 'buffOwn'; atk?: number; hp?: number; grantKw?: Keyword[]; dur: Dur; subtypes?: string[] }
  | { t: 'grantKw'; kw: Keyword[]; target: TargetSpec; dur: Dur }
  | { t: 'destroy'; target: TargetSpec }
  | { t: 'destroyPerm'; target: TargetSpec }
  | { t: 'bounce'; target: TargetSpec }
  | { t: 'exile'; target: TargetSpec }
  | { t: 'exileDiscard'; n: number; who: 'self' | 'opp' } // exile up to n creature cards from a discard pile
  | { t: 'sacrifice'; target: TargetSpec }
  | { t: 'draw'; n: number; who: 'self' | 'opp' }
  | { t: 'discardRandom'; n: number; who: 'self' | 'opp' }
  | { t: 'discardWorst'; n: number } // discard the n most expensive cards from own hand
  | { t: 'heal'; n: number; who: 'self' | 'opp' }
  | { t: 'token'; n: number; atk: number; hp: number; subtypes: string[]; kw?: Keyword[]; name: string; token?: string }
  | { t: 'essence'; n: number; temp: boolean }
  | { t: 'counter' } // counter a spell on the stack (chosen at cast time)
  | { t: 'returnFromDiscard'; to: 'hand' | 'battlefield'; maxEssence: number; pick: 'auto-best' | 'choice' }
  | { t: 'selfToHand' } // return this card (it is in the discard pile) to its owner's hand
  | { t: 'attach' } // attach this equipment to the ability's chosen creature
  | { t: 'addCounter'; n: number } // put n counters on this ritual
  | { t: 'removeCounter'; n: number }; // remove n counters from this ritual

// ------------------------------------------------------------
// Triggers / activated abilities / statics / rituals
// ------------------------------------------------------------

export type TriggerEvent =
  | 'summoned' // this permanent entered the battlefield
  | 'died' // this permanent was destroyed
  | 'attacked' // this creature was declared as attacker
  | 'blocked' // this creature was declared as blocker
  | 'combatKill' // this creature destroyed an opposing creature in combat
  | 'anyCombatKill' // any creature you control destroyed a creature in combat
  | 'dealtDamageToSovereign' // this creature dealt combat damage to a Sovereign
  | 'allyDied' // another creature you control was destroyed
  | 'enemyCreatureDied' // a creature an opponent controls was destroyed
  | 'allySummoned' // you summoned another creature
  | 'miracleCast' // you cast a Miracle
  | 'creation' // at the start of your Creation (turn beginning)
  | 'dawn' // at your Dawn (turn ending)
  | 'attackDeclared2'; // you declared an attack with 2+ creatures

export interface TriggerSpec {
  event: TriggerEvent;
  effects: Effect[];
  oncePerTurn?: boolean;
  /**
   * Phase 5 Sovereign zone: when true this trigger is explicitly designed to
   * function while the card is a player's Sovereign (it fires from the
   * Sovereign zone for the controlling player). Without the flag,
   * battlefield-dependent triggers never fire for a Sovereign — the card never
   * enters, leaves or acts on the battlefield.
   */
  sovereignZone?: boolean;
  /** optional additional cost; engine pays automatically when affordable (auto-yes) */
  costEssence?: number;
  /** firing condition, checked against game state */
  cond?: 'creatureDestroyedThisTurn' | 'control3Creatures' | 'discardHasCreature' | 'none';
  text: string;
}

export interface ActivatedSpec {
  name: string;
  /** Essence is the only resource (Phase 5): every cost is Essence. */
  essence?: number;
  exhaust?: boolean; // requires exhausting the source (not usable while sick)
  sacrifice?: boolean; // sacrifice the source as an additional cost
  oncePerTurn?: boolean;
  /** creation: only during your own Creation. response: any response window. any: both. */
  timing: 'creation' | 'response' | 'any';
  target?: TargetSpec;
  effects: Effect[];
  text: string;
}

/** Passive static bonuses granted by temples / relics / equipment — and,
 *  since Phase 5, by a player's Sovereign while it commands from the
 *  Sovereign zone. */
export interface StaticSpec {
  atk?: number;
  hp?: number;
  /** restrict to creatures with one of these subtypes */
  subtypes?: string[];
  /** keywords granted to affected creatures */
  grantKw?: Keyword[];
  text: string;
}

export interface RitualSpec {
  model: 'countdown' | 'condition' | 'activation';
  counters: number; // initial counters placed on entry
  interval?: 'creation' | 'dawn'; // countdown tick: turn start or turn end
  threshold?: number; // activation model: complete when counters reach this
  autoSac?: boolean; // sacrifice as soon as counters reach 0
  final?: Effect[]; // effects on completion
  finalText: string;
}

// ------------------------------------------------------------
// Card definitions (the database)
// ------------------------------------------------------------

export type Rarity = 'common' | 'uncommon' | 'rare';

export interface CardDef {
  id: string; // unique, e.g. 'FLM-C01' (legacy prefixes WAR/NAT/DEA/NEU are stable)
  name: string;
  type: CardType;
  domain: DomainId;
  /**
   * The card's color(s). When omitted, the color is derived from `domain`
   * (Neutral cards are colorless). Multicolor cards list every color here;
   * a card is legal in a deck when it shares AT LEAST ONE color with the
   * deck's Sovereign — partial matches are allowed.
   */
  colors?: ColorId[];
  subtypes: string[];
  /** expansion the card belongs to (registry-driven, data-defined sets) */
  expansion: string;
  legendary?: boolean;
  equipment?: boolean; // relic subtype: attaches to a creature
  essence: number;
  atk?: number;
  hp?: number;
  keywords?: Keyword[];
  /** spell effects (miracles, interventions) */
  effects?: Effect[];
  /** which spells this counter-effect may target on the stack */
  counterRestriction?: 'miracle' | 'intervention' | 'any';
  triggers?: TriggerSpec[];
  activated?: ActivatedSpec[];
  static?: StaticSpec;
  ritual?: RitualSpec;
  rarity: Rarity;
  text: string;
  flavor?: string;
  // ---- optional lore metadata (merged from src/lib/game/lore.ts) ----
  plane?: string;
  region?: string;
  faction?: string;
  species?: string;
  character?: string;
  /** illustration direction brief for the art pipeline */
  art?: string;
}

// ------------------------------------------------------------
// The Sovereign zone (Phase 5)
// ------------------------------------------------------------
//
// Any creature card may be selected as a Sovereign. The Sovereign never
// enters the battlefield: it commands from a dedicated zone, its static
// (passive) effects are permanently active for its controller, and its
// activated abilities are usable as though the creature were on the
// battlefield (normal costs, timing and restrictions). Sovereigns cannot
// attack, block, be sacrificed, destroyed, exiled, damaged, targeted or
// otherwise affected by ordinary battlefield interactions.

/** Runtime state of a player's Sovereign in the command zone. */
export interface SovereignState {
  /** the creature card commanding the deck (never also in the 39-card main deck) */
  cardId: string;
  /** synthetic uid — ability stack items reference it; it is NEVER a battlefield perm */
  uid: number;
  /** Sovereign-exhaustion (paid as an ability cost), clears at turn start */
  exhausted: boolean;
  /** once-per-turn trackers for sovereign abilities */
  usedThisTurn: string[];
}

// ------------------------------------------------------------
// Runtime instances
// ------------------------------------------------------------

export interface CardInstance {
  uid: number;
  cardId: string;
  owner: PlayerId;
}

export interface TempBuff {
  atk: number;
  hp: number;
  grantKw: Keyword[];
  dur: Dur;
}

/** A permanent on the battlefield (creature, temple, relic, ritual). */
export interface Perm {
  uid: number;
  cardId: string;
  owner: PlayerId;
  controller: PlayerId;
  type: 'creature' | 'temple' | 'relic' | 'ritual';
  subtypes: string[];
  legendary: boolean;
  equipment: boolean;
  attachedTo?: number; // uid of equipped creature
  baseAtk: number;
  baseHp: number;
  markedDamage: number;
  baseKw: Keyword[];
  buffs: TempBuff[]; // temp + permanent buffs
  counters: number;
  exhausted: boolean;
  sick: boolean; // summoning sickness: cannot attack or use exhaustion abilities
  usedThisTurn: string[]; // once-per-turn trackers
  cameFrom: 'hand' | 'effect'; // 'effect' = token / returned
  lastDamager?: PlayerId; // last source that dealt damage to this creature
  lastDamageCombat?: boolean;
  lastCombatSource?: number; // uid of creature that dealt lethal combat damage
  deathTouched?: boolean; // received positive Deathtouch damage this turn
}

export interface StackItem {
  uid: number;
  kind: 'spell' | 'ability' | 'trigger';
  name: string;
  controller: PlayerId;
  cardId?: string;
  cardUid?: number; // hand uid of the spell being cast
  castCard?: CardInstance; // the card itself while the spell is on the stack
  sourceUid?: number; // battlefield uid — or Sovereign uid for sovereign abilities
  /** true when sourceUid is a Sovereign-zone uid (UI styling, immunity checks) */
  fromSovereign?: boolean;
  targetUids: number[]; // permanent uids (or stack uids for counters)
  targetPlayer?: PlayerId; // Sovereign target for creature-or-Sovereign spells
  effects: Effect[];
  isSpellType?: CardType;
}

export interface CombatAssignment {
  uid: number; // attacking creature
  target: number | 'sovereign'; // 'sovereign' or blocker creature uid (Guard target)
}

export interface CombatState {
  attackers: CombatAssignment[];
  blocks: Record<number, number>; // blocker uid -> attacker uid
  order: Record<number, number[]>; // attacker uid -> blocker uids in damage order
}

// The turn has three phases: Creation → Combat → Dawn (turn ending).
export type Phase = 'creation' | 'combat' | 'dawn' | 'gameover';
export type CombatStep =
  | 'before-combat'
  | 'declare-attackers'
  | 'attackers-response'
  | 'declare-blockers'
  | 'blockers-response'
  | 'first-strike'
  | 'pre-normal-damage'
  | 'normal-damage'
  | 'post-combat';

export interface LogEntry {
  turn: number;
  player?: PlayerId;
  text: string;
  kind: 'phase' | 'action' | 'combat' | 'effect' | 'life' | 'error';
}

/** Pending decision the engine waits for. */
export interface Pending {
  kind: 'priority' | 'attackers' | 'blockers' | 'discard-dawn';
  player: PlayerId;
  prompt: string;
  cardUids?: number[];
}

export interface PlayerStats {
  essenceSpent: number;
  essenceTotal: number;
  sovereignAbilities: number;
  cardsDrawn: number;
  creaturesLost: number;
  creaturesKilled: number;
  spellsCast: number;
  interventionsCast: number;
  damageDealtToSovereign: number;
}

export interface MatchReport {
  winner: PlayerId | 'draw' | null;
  startingPlayer: PlayerId;
  turns: number;
  finalHealth: [number, number];
  stats: [PlayerStats, PlayerStats];
  keyEvents: { turn: number; text: string }[];
}

export interface PlayerState {
  id: PlayerId;
  /** the Sovereign: any creature card, commanding from the Sovereign zone */
  sovereign: SovereignState;
  health: number;
  /** number of own turns taken — maximum Essence = ESSENCE_CURVE(dawns) */
  dawns: number;
  maxEssence: number;
  essence: number;
  tempEssence: number;
  deck: CardInstance[];
  hand: CardInstance[];
  discard: CardInstance[];
  exile: CardInstance[];
  passed: boolean;
  lost: boolean;
}

export interface GameState {
  players: [PlayerState, PlayerState];
  turn: number;
  active: PlayerId;
  phase: Phase;
  /** combat sub-steps; turn-start/dawn-* mark automatic upkeep inside creation/dawn */
  step?: CombatStep | 'turn-start' | 'dawn-window' | 'dawn-end' | 'dawn-hand';
  stack: StackItem[];
  battlefield: Perm[];
  combat?: CombatState;
  log: LogEntry[];
  rngSeed: number;
  uidCounter: number;
  pending: Pending | null;
  priority: PlayerId | null;
  winner: PlayerId | 'draw' | null;
  stats: MatchReport;
  /** any creature was destroyed during the current turn (Arena condition) */
  creatureDestroyedThisTurn: boolean;
  config: {
    startingPlayer: PlayerId;
    humanPlayer: PlayerId;
    vsAi: boolean;
    /** simulations run silent (no log writes) and mutate state in place */
    silent?: boolean;
  };
}

// ------------------------------------------------------------
// Actions (dispatched by UI or AI)
// ------------------------------------------------------------

export type GameAction =
  | { t: 'pass' }
  | { t: 'concede'; player: PlayerId }
  | {
      t: 'playCard';
      cardUid: number;
      targetUids: number[];
      targetPlayer?: PlayerId;
    }
  | {
      t: 'activate';
      sourceUid: number;
      index: number;
      targetUids: number[];
      /** Sovereign target for creature-or-Sovereign abilities (Phase 5) */
      targetPlayer?: PlayerId;
    }
  | { t: 'attackers'; attacks: CombatAssignment[] }
  | { t: 'blockers'; blocks: { blockerUid: number; attackerUid: number }[] }
  | { t: 'discard-dawn'; cardUids: number[] }
  | { t: 'proceed' };

export interface GameConfig {
  deckA: string[]; // the 39 main-deck card ids for player 0
  deckB: string[]; // the 39 main-deck card ids for player 1
  /** Sovereign creature card ids (validated: must be creatures) */
  sovereignA: string;
  sovereignB: string;
  seed: number;
  startingPlayer?: PlayerId | 'random';
  humanPlayer: PlayerId;
  vsAi: boolean;
  silent?: boolean;
}
