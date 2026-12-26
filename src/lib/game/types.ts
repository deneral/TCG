// ============================================================
// Echoes of Eternity — core type definitions (The Five Realms)
// All numerical balance values live in constants.ts (configurable).
// Terminology (2026 core-set rework): Essence (the single resource),
// Champion (player identity — any creature card commanding from the
// Champion zone), Dawn / Battle / Dusk (the three phases),
// Intervention (the unified spell type), Graveyard (the discard
// pile), Rite (the countdown-permanent type).
//
// Core-set rules:
//  - Decks are exactly 39 main-deck cards + 1 Champion creature.
//  - A card is legal when it shares at least one color with the
//    Champion (Neutral/colorless cards are legal everywhere).
//  - Essence is the only resource.
//  - Any card playable during Dawn is also playable during Dusk.
// ============================================================

export type PlayerId = 0 | 1;

/** The five primary domains + neutral (data-driven, see registry.ts). */
export type DomainId = 'ember' | 'verdant' | 'umbral' | 'arcane' | 'radiant' | 'neutral';

/**
 * The five colors. Every card carries one or more of them (see
 * `colorsOfCard` in colors.ts); a card is legal in a deck when it
 * shares at least one color with the deck's Champion. Neutral
 * (colorless) cards carry no color and are legal in every deck.
 */
export type ColorId = 'ember' | 'verdant' | 'umbral' | 'arcane' | 'radiant';

/** Stable display/serialization order of the five colors. */
export const COLOR_IDS: readonly ColorId[] = ['ember', 'verdant', 'umbral', 'arcane', 'radiant'];

/**
 * The four collectible card types of the core set. There are no
 * Relics and no Miracles: every spell is an Intervention.
 */
export type CardType =
  | 'creature'
  | 'temple'
  | 'intervention'
  | 'rite';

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
  | 'ward'
  | 'cannotBlock';

/** Ward X carries a value; others are flags. */
export interface Keyword {
  id: KeywordId;
  x?: number;
}

export const KEYWORD_TEXT: Record<KeywordId, string> = {
  trample: 'Trample — excess combat damage passes through blockers to the defending Champion.',
  flying: 'Flying — can only be blocked by Flying or Reach creatures.',
  reach: 'Reach — can block Flying creatures.',
  vigilance: 'Vigilance — does not exhaust when attacking.',
  haste: 'Haste — can attack and use exhaustion abilities the turn it enters play.',
  firstStrike: 'First Strike — deals combat damage before creatures without First Strike.',
  lifelink: 'Lifelink — combat damage dealt by this creature also heals its controller.',
  deathtouch: 'Deathtouch — any positive combat damage dealt to a creature destroys it.',
  guard: 'Guard — opponents must attack this creature if able, before other legal targets.',
  ward: 'Ward — opponents must pay X Essence when targeting this permanent with a spell or ability.',
  cannotBlock: 'Cannot block — this creature can never be declared as a blocker.',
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
  sigil: 'ember' | 'verdant' | 'umbral' | 'arcane' | 'radiant' | 'neutral';
}

export interface ExpansionDef {
  id: string; // stable identifier ('core', ...)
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
  | 'chosen-creature-or-champion' // creature or a player's Champion
  | 'attacking-or-blocking'
  | 'chosen-attacker'
  | 'chosen-permanent-opp' // temple / rite of an opponent
  | 'chosen-permanent' // any temple / rite
  | 'event' // the creature that caused a trigger (captured at trigger time)
  | 'chosen' // the uid(s) chosen when this spell/ability was put on the stack
  | 'auto-strongest-opp' // resolved at effect time: strongest opposing creatures
  | 'auto-weakest-own' // resolved at effect time: your weakest creature (sacrifice costs)
  | 'opp-champion'
  | 'self-champion';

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

/** Durations: 'dusk' expires at the end of the current turn;
 * 'next-dusk' survives one cleanup and expires at the end of the
 * NEXT turn; 'perm' lasts forever. */
export type Dur = 'dusk' | 'next-dusk' | 'perm';

export type Effect =
  | { t: 'damage'; n: number; target: TargetSpec }
  | { t: 'damageChampion'; n: number; who: 'opp' | 'self' }
  | { t: 'damageAllCreatures'; n: number; who: 'opp' | 'all' }
  | { t: 'damageAttackers'; n: number; who: 'opp' | 'all' }
  | { t: 'buff'; atk?: number; hp?: number; target: TargetSpec; dur: Dur }
  | { t: 'buffOwn'; atk?: number; hp?: number; grantKw?: Keyword[]; dur: Dur; subtypes?: string[]; excludeEvent?: boolean }
  | { t: 'buffAttackers'; atk: number; dur: Dur }
  | { t: 'grantKw'; kw: Keyword[]; target: TargetSpec; dur: Dur }
  | { t: 'shieldOwn' } // your creatures cannot be destroyed by damage until Dusk
  | { t: 'exhaust'; target: TargetSpec } // exhaust a creature; it will not ready at its controller's next Dawn
  | { t: 'deathMark'; n: number; target: TargetSpec } // when the target dies this turn, deal n damage to the opposing Champion
  | { t: 'cleanDamage'; target: TargetSpec } // remove all marked damage from target
  | { t: 'destroy'; target: TargetSpec }
  | { t: 'destroyPerm'; target: TargetSpec }
  | { t: 'bounce'; target: TargetSpec; n?: number } // n>1 only with auto-strongest-opp
  | { t: 'exile'; target: TargetSpec }
  | { t: 'exileGraveyard'; n: number; who: 'self' | 'opp' } // exile up to n creature cards from a Graveyard
  | { t: 'sacrifice'; target: TargetSpec }
  | { t: 'draw'; n: number; who: 'self' | 'opp' }
  | { t: 'discardRandom'; n: number; who: 'self' | 'opp' }
  | { t: 'discardChoice'; n: number; who: 'self' | 'opp' } // "discard a card" — the discarding player chooses (AI/sims auto-pick)
  | { t: 'discardWorst'; n: number } // legacy auto-discard (highest Essence cost) — kept for compat
  | { t: 'essenceRamp'; n: number } // permanently raise maximum Essence (hard cap 12)
  | { t: 'heal'; n: number; who: 'self' | 'opp' }
  | { t: 'token'; n: number; atk: number; hp: number; subtypes: string[]; kw?: Keyword[]; name: string; token?: string }
  | { t: 'essence'; n: number; temp: boolean }
  | { t: 'counter' } // counter an Intervention on the stack (chosen at cast time)
  | { t: 'returnFromGraveyard'; to: 'hand' | 'battlefield'; maxEssence: number; pick: 'auto-best' | 'choice'; n?: number }
  | { t: 'selfToHand' } // return this card (it is in the Graveyard) to its owner's hand
  | { t: 'addCounter'; n: number } // put n counters on this rite
  | { t: 'removeCounter'; n: number }; // remove n counters from this rite

// ------------------------------------------------------------
// Triggers / activated abilities / statics / rites
// ------------------------------------------------------------

export type TriggerEvent =
  | 'summoned' // this permanent entered the battlefield
  | 'died' // this permanent was destroyed
  | 'attacked' // this creature was declared as attacker
  | 'blocked' // this creature was declared as blocker
  | 'survivedCombat' // this creature took combat damage and lived
  | 'combatKill' // this creature destroyed an opposing creature in combat
  | 'anyCombatKill' // any creature you control destroyed a creature in combat
  | 'dealtDamageToChampion' // this creature dealt combat damage to a Champion
  | 'allyDied' // another creature you control was destroyed
  | 'enemyCreatureDied' // a creature an opponent controls was destroyed
  | 'anyCreatureDied' // any creature (either side, other than this permanent) was destroyed
  | 'allySummoned' // you summoned another creature
  | 'interventionCast' // you cast an Intervention (the unified spell-cast event)
  | 'dawn' // at the start of your Dawn (turn beginning)
  | 'dusk' // at your Dusk (turn ending)
  | 'attackDeclared2'; // you declared an attack with 2+ creatures

export interface TriggerSpec {
  event: TriggerEvent;
  effects: Effect[];
  oncePerTurn?: boolean;
  /**
   * Champion zone: when true this trigger is explicitly designed to
   * function while the card is a player's Champion (it fires from the
   * Champion zone for the controlling player). Without the flag,
   * battlefield-dependent triggers never fire for a Champion — the card never
   * enters, leaves or acts on the battlefield.
   */
  championZone?: boolean;
  /** optional additional cost; engine pays automatically when affordable (auto-yes) */
  costEssence?: number;
  /** firing condition, checked against game state */
  cond?: 'creatureDestroyedThisTurn' | 'control3Creatures' | 'graveyardHasCreature' | 'summonedCost4' | 'summonedHasHaste' | 'none';
  text: string;
}

export interface ActivatedSpec {
  name: string;
  /** Essence is the only resource: every cost is Essence. */
  essence?: number;
  exhaust?: boolean; // requires exhausting the source (not usable while sick)
  sacrifice?: boolean; // sacrifice the source as an additional cost
  oncePerTurn?: boolean;
  /** dawn: only during your own Dawn or Dusk window. response: any response window. any: both. */
  timing: 'dawn' | 'response' | 'any';
  target?: TargetSpec;
  effects: Effect[];
  text: string;
}

/** Passive static bonuses granted by temples — and, since the
 * Champion-zone rework, by a player's Champion while it commands
 * from the Champion zone. */
export interface StaticSpec {
  atk?: number;
  hp?: number;
  /** restrict to creatures with one of these subtypes */
  subtypes?: string[];
  /** restrict to creatures with one of these keywords */
  hasKw?: KeywordId[];
  /** keywords granted to affected creatures */
  grantKw?: Keyword[];
  text: string;
}

/** Rite spec — the countdown-permanent card type. */
export interface RiteSpec {
  model: 'countdown' | 'condition' | 'activation';
  counters: number; // initial counters placed on entry
  /** countdown tick: at the controller's Dawn (turn start) or Dusk (turn end) */
  interval?: 'dawn' | 'dusk';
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
  id: string; // unique, e.g. 'EMB-C001' (EMB/VRD/UMB/ARC/RAD/MUL/NEU prefixes)
  name: string;
  type: CardType;
  domain: DomainId;
  /**
   * The card's color(s). When omitted, the color is derived from `domain`
   * (Neutral cards are colorless). Multicolor cards list every color here;
   * a card is legal in a deck when it shares AT LEAST ONE color with the
   * deck's Champion — partial matches are allowed.
   */
  colors?: ColorId[];
  subtypes: string[];
  /** expansion the card belongs to (registry-driven, data-defined sets) */
  expansion: string;
  legendary?: boolean;
  essence: number;
  atk?: number;
  hp?: number;
  keywords?: Keyword[];
  /** Intervention spell effects */
  effects?: Effect[];
  /** optional play-time condition (checked before the spell goes on the stack) */
  castCond?: 'control3Creatures' | 'needOwnCreature';
  /** which spells this counter-effect may target on the stack (unified: Interventions only) */
  counterRestriction?: 'any';
  triggers?: TriggerSpec[];
  activated?: ActivatedSpec[];
  static?: StaticSpec;
  rite?: RiteSpec;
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
// The Champion zone
// ------------------------------------------------------------
//
// Any creature card may be selected as a Champion. The Champion never
// enters the battlefield: it commands from a dedicated zone, its static
// (passive) effects are permanently active for its controller, and its
// activated abilities are usable as though the creature were on the
// battlefield (normal costs, timing and restrictions). Champions cannot
// attack, block, be sacrificed, destroyed, exiled, damaged, targeted or
// otherwise affected by ordinary battlefield interactions.

/** Runtime state of a player's Champion in the command zone. */
export interface ChampionState {
  /** the creature card commanding the deck (never also in the 39-card main deck) */
  cardId: string;
  /** synthetic uid — ability stack items reference it; it is NEVER a battlefield perm */
  uid: number;
  /** Champion-exhaustion (paid as an ability cost), clears at turn start */
  exhausted: boolean;
  /** once-per-turn trackers for champion abilities */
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

/** A permanent on the battlefield (creature, temple, rite). */
export interface Perm {
  uid: number;
  cardId: string;
  owner: PlayerId;
  controller: PlayerId;
  type: 'creature' | 'temple' | 'rite';
  subtypes: string[];
  legendary: boolean;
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
  /** cannot be destroyed by damage until Dusk (Last Stand) */
  shielded?: boolean;
  /** will not ready at its controller's next Dawn (Temporal Snare) */
  stunNextDawn?: boolean;
  /** pending Bloodbrand mark: deal dmg to the opposing Champion when this dies this turn */
  deathMark?: { by: PlayerId; dmg: number };
}

export interface StackItem {
  uid: number;
  kind: 'spell' | 'ability' | 'trigger';
  name: string;
  controller: PlayerId;
  cardId?: string;
  cardUid?: number; // hand uid of the spell being cast
  castCard?: CardInstance; // the card itself while the spell is on the stack
  sourceUid?: number; // battlefield uid — or Champion uid for champion abilities
  /** true when sourceUid is a Champion-zone uid (UI styling, immunity checks) */
  fromChampion?: boolean;
  targetUids: number[]; // permanent uids (or stack uids for counters)
  targetPlayer?: PlayerId; // Champion target for creature-or-Champion spells
  effects: Effect[];
  isSpellType?: CardType;
}

export interface BattleAssignment {
  uid: number; // attacking creature
  target: number | 'champion'; // 'champion' or blocker creature uid (Guard target)
}

export interface BattleState {
  attackers: BattleAssignment[];
  blocks: Record<number, number>; // blocker uid -> attacker uid
  order: Record<number, number[]>; // attacker uid -> blocker uids in damage order
}

/** The turn has three phases — Dawn, Battle, Dusk — plus the
 * opening mulligan and the terminal state. */
export type Phase = 'mulligan' | 'dawn' | 'battle' | 'dusk' | 'gameover';
export type BattleStep =
  | 'before-battle'
  | 'declare-attackers'
  | 'attackers-response'
  | 'declare-blockers'
  | 'blockers-response'
  | 'first-strike'
  | 'pre-normal-damage'
  | 'normal-damage'
  | 'post-battle';

export interface LogEntry {
  turn: number;
  player?: PlayerId;
  text: string;
  kind: 'phase' | 'action' | 'battle' | 'effect' | 'life' | 'error';
}

/** Pending decision the engine waits for. */
export interface Pending {
  kind: 'priority' | 'attackers' | 'blockers' | 'discard-dusk' | 'discard' | 'mulligan';
  player: PlayerId;
  prompt: string;
  cardUids?: number[];
  /** discard: how many cards the player must choose */
  n?: number;
  /** mulligan: the Health cost of taking another redraw */
  mulliganCost?: number;
}

export interface PlayerStats {
  essenceSpent: number;
  essenceTotal: number;
  championAbilities: number;
  cardsDrawn: number;
  creaturesLost: number;
  creaturesKilled: number;
  spellsCast: number;
  interventionsCast: number;
  damageDealtToChampion: number;
}

export interface MatchReport {
  winner: PlayerId | 'draw' | null;
  startingPlayer: PlayerId;
  turns: number;
  finalHealth: [number, number];
  /** mulligans taken by each player during the opening */
  mulligans: [number, number];
  stats: [PlayerStats, PlayerStats];
  keyEvents: { turn: number; text: string }[];
}

export interface PlayerState {
  id: PlayerId;
  /** the Champion: any creature card, commanding from the Champion zone */
  champion: ChampionState;
  health: number;
  /** number of own turns taken — maximum Essence = ESSENCE_CURVE(dawns) */
  dawns: number;
  /** permanent Essence ramp: raises the curve maximum by this much
   * (Roots of the World and friends); the hard cap CFG.maxEssence still applies */
  essenceBonus: number;
  maxEssence: number;
  essence: number;
  tempEssence: number;
  deck: CardInstance[];
  hand: CardInstance[];
  graveyard: CardInstance[];
  exile: CardInstance[];
  passed: boolean;
  lost: boolean;
  /** mulligans taken during the opening (escalating Health cost) */
  mulligans: number;
  /** mulligan decision finished (kept the hand) */
  mulliganKept: boolean;
}

export interface GameState {
  players: [PlayerState, PlayerState];
  turn: number;
  active: PlayerId;
  phase: Phase;
  /** battle sub-steps; turn-start/dusk-* mark automatic upkeep inside dawn/dusk */
  step?: BattleStep | 'turn-start' | 'dusk-window' | 'dusk-end' | 'dusk-hand';
  stack: StackItem[];
  battlefield: Perm[];
  battle?: BattleState;
  log: LogEntry[];
  rngSeed: number;
  uidCounter: number;
  pending: Pending | null;
  /** queued "discard a card of your choice" decisions opened after the
   * current stack item finishes resolving (interactive games only) */
  discardQueue: { player: PlayerId; n: number; source: string }[];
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
    /** skip the opening mulligan phase entirely (fast simulations) */
    noMulligan?: boolean;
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
      /** Champion target for creature-or-Champion abilities */
      targetPlayer?: PlayerId;
    }
  | { t: 'attackers'; attacks: BattleAssignment[] }
  | { t: 'blockers'; blocks: { blockerUid: number; attackerUid: number }[] }
  | { t: 'discard-dusk'; cardUids: number[] }
  | { t: 'discard-choice'; cardUids: number[] } // answer to a pending 'discard' window
  | { t: 'mulligan'; player: PlayerId; take: boolean }
  | { t: 'proceed' };

export interface GameConfig {
  deckA: string[]; // the 39 main-deck card ids for player 0
  deckB: string[]; // the 39 main-deck card ids for player 1
  /** Champion creature card ids (validated: must be creatures) */
  championA: string;
  championB: string;
  seed: number;
  startingPlayer?: PlayerId | 'random';
  humanPlayer: PlayerId;
  vsAi: boolean;
  silent?: boolean;
  /** skip the opening mulligan phase entirely (fast simulations) */
  noMulligan?: boolean;
}
