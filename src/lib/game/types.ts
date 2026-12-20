// ============================================================
// Echoes of Eternity — core type definitions
// All numerical balance values live in constants.ts (configurable).
// Terminology: Essence (primary resource), Echoes (secondary resource),
// Sovereign (player identity), Ascendant Power (signature ability).
// ============================================================

export type PlayerId = 0 | 1;

/** The five primary domains + neutral (data-driven, see registry.ts). */
export type DomainId = 'flame' | 'wilds' | 'umbral' | 'astral' | 'radiant' | 'neutral';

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
  | 'ward'
  | 'challenge';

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
  challenge: 'Challenge — this creature must be blocked if the defender controls a creature that can block it.',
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
  /** exclude the ability's source permanent (for "another creature you control") */
  notSelf?: boolean;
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
  | { t: 'echo'; n: number }
  | { t: 'essence'; n: number; temp: boolean }
  | { t: 'counter' } // counter a spell on the stack (chosen at cast time)
  | { t: 'returnFromDiscard'; to: 'hand' | 'battlefield'; maxEssence: number; pick: 'auto-best' | 'choice' }
  | { t: 'selfToHand' } // return this card (it is in the discard pile) to its owner's hand
  | { t: 'attach' } // attach this equipment to the ability's chosen creature
  | { t: 'addCounter'; n: number } // put n counters on this ritual
  | { t: 'removeCounter'; n: number } // remove n counters from this ritual
  | { t: 'scry'; n: number } // Foresee: look at the top n cards of your deck, keep the castable-soonest on top, send the rest to the bottom
  | { t: 'copySpell' } // Reflection: put a copy of the top spell on the stack (same targets) above this
  | { t: 'shield'; n: number; target: TargetSpec } // Aegis: target creature's next n damage is prevented (persists until consumed)
  | { t: 'schedule'; at: ScheduleAt; effects: Effect[]; text: string }; // Delay/Debt: resolve effects at a future turn boundary

// ------------------------------------------------------------
// Triggers / activated abilities / statics / rituals
// ------------------------------------------------------------

export type ScheduleAt = 'nextCreation' | 'nextDawn' | 'oppNextCreation' | 'oppNextDawn';

export interface ScheduledItem {
  uid: number;
  byPlayer: PlayerId;
  at: ScheduleAt;
  name: string;
  effects: Effect[];
}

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
  | 'echoGained' // you gained one or more Echoes
  | 'miracleCast' // you cast a Miracle
  | 'creation' // at the start of your Creation (turn beginning)
  | 'dawn' // at your Dawn (turn ending)
  | 'attackDeclared2' // you declared an attack with 2+ creatures
  | 'attackDeclared3' // you declared an attack with 3+ creatures (Momentum)
  | 'oppCastSpell' // the opposing player cast a Miracle or Intervention (Judgment)
  | 'oppAttacked'; // the opposing player declared one or more attackers (Judgment)

export interface TriggerSpec {
  event: TriggerEvent;
  effects: Effect[];
  oncePerTurn?: boolean;
  /** optional additional cost; engine pays automatically when affordable (auto-yes) */
  costEssence?: number;
  costEcho?: number;
  /** optional life payment as part of the cost (cannot be lethal) */
  costHealth?: number;
  /** firing condition, checked against game state */
  cond?: 'creatureDestroyedThisTurn' | 'control3Creatures' | 'control4Creatures' | 'control5Creatures' | 'discardHasCreature' | 'none';
  text: string;
}

export interface ActivatedSpec {
  name: string;
  essence?: number;
  echo?: number;
  /** pay n Health as an additional cost (cannot be paid if it would be lethal) */
  costHealth?: number;
  exhaust?: boolean; // requires exhausting the source (not usable while sick)
  sacrifice?: boolean; // sacrifice the source as an additional cost
  oncePerTurn?: boolean;
  /** creation: only during your own Creation. response: any response window. any: both. */
  timing: 'creation' | 'response' | 'any';
  target?: TargetSpec;
  effects: Effect[];
  text: string;
}

/** Passive static bonuses granted by temples / relics / equipment. */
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

/** Edict: a rule imposed on opponents while this permanent is controlled. */
export interface EdictSpec {
  /** opposing creatures with Essence cost below this cannot be declared as attackers */
  oppMinAttackerCost: number;
  text: string;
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
  /** second required domain: when set, this card is a HYBRID and is legal only
   *  in decks whose primary+secondary domain pair matches {domain, secondaryDomain} */
  secondaryDomain?: DomainId;
  subtypes: string[];
  /** expansion the card belongs to (registry-driven, data-defined sets) */
  expansion: string;
  legendary?: boolean;
  equipment?: boolean; // relic subtype: attaches to a creature
  essence: number;
  echo?: number;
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
  /** Edict static: restricts opponent attacks while this permanent is controlled */
  edict?: EdictSpec;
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
// Sovereign definitions (player identities — data-driven)
// ------------------------------------------------------------

/** Events a Sovereign passive can listen for. */
export type SovereignPassiveEvent =
  | 'ownCombatKill' // one of your creatures destroyed an opposing creature in combat
  | 'ownSummon' // you summoned a creature
  | 'ownCreatureDied' // one of your creatures was destroyed
  | 'creation' // the start of your Creation (turn beginning)
  | 'miracleCast'; // you cast a Miracle

export interface SovereignPassiveCond {
  /** ownSummon: creature's Essence cost must be at least this */
  minEssenceCost?: number;
  /** you must control 3+ creatures */
  control3Creatures?: boolean;
  /** ownCreatureDied: the death must be self-caused (a sacrifice or one of
   * the player's own effects) — opponent-caused deaths already pay the
   * universal Fallen Presence rule, and the toll does not double-dip it */
  selfCaused?: boolean;
}

export interface SovereignPassiveSpec {
  id: string; // stable passive id, e.g. 'aureth-bloodshed'
  name: string;
  text: string;
  event: SovereignPassiveEvent;
  oncePerTurn: boolean;
  /** optional additional cost; auto-paid when affordable */
  costEssence?: number;
  cond?: SovereignPassiveCond;
  /** effects resolved immediately (Sovereign Abilities are not stackable) */
  effects: Effect[];
}

export interface SovereignPowerSpec {
  name: string;
  echoCost: number;
  text: string;
  /** resolved through the stack when activated */
  effects: Effect[];
}

export interface SovereignDef {
  id: string; // stable id, e.g. 'aureth'
  name: string;
  title: string;
  domain: DomainId; // primary domain (deckbuilding compatibility)
  health: number;
  passive: SovereignPassiveSpec;
  power: SovereignPowerSpec;
  flavor: string;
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
  /** Aegis: remaining damage this creature will prevent (consumed first) */
  shield: number;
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
  kind: 'spell' | 'ability' | 'trigger' | 'power';
  name: string;
  controller: PlayerId;
  cardId?: string;
  cardUid?: number; // hand uid of the spell being cast
  castCard?: CardInstance; // the card itself while the spell is on the stack
  sourceUid?: number; // battlefield uid of the ability's source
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
  kind: 'phase' | 'action' | 'combat' | 'echo' | 'effect' | 'life' | 'error';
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
  echoesGenerated: number;
  echoesSpent: number;
  cardsDrawn: number;
  creaturesLost: number;
  creaturesKilled: number;
  powers: number;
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
  sovereignId: string;
  health: number;
  /** number of own Dawns seen — max Essence = min(dawns, 10) */
  dawns: number;
  maxEssence: number;
  essence: number;
  tempEssence: number;
  echoes: number;
  echoGenThisTurn: number;
  deck: CardInstance[];
  hand: CardInstance[];
  discard: CardInstance[];
  exile: CardInstance[];
  passed: boolean;
  /** universal Echo rule: first opposing destruction of one of your creatures per turn */
  echoFallenUsed: boolean;
  /** universal Echo rule: first time each turn your combat damage reaches a Sovereign */
  echoStrikeUsed: boolean;
  /** Ascendant Power used this turn */
  powerUsed: boolean;
  passiveUsed: string[];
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
  /** Delayed effects (Delay / Debt) queued to resolve at turn boundaries */
  scheduled: ScheduledItem[];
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
    }
  | { t: 'power' }
  | { t: 'attackers'; attacks: CombatAssignment[] }
  | { t: 'blockers'; blocks: { blockerUid: number; attackerUid: number }[] }
  | { t: 'discard-dawn'; cardUids: number[] }
  | { t: 'proceed' };

export interface GameConfig {
  deckA: string[]; // card ids for player 0
  deckB: string[]; // card ids for player 1
  sovereignA: string;
  sovereignB: string;
  seed: number;
  startingPlayer?: PlayerId | 'random';
  humanPlayer: PlayerId;
  vsAi: boolean;
  silent?: boolean;
}
