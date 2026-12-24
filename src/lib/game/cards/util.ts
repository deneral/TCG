// ============================================================
// Card authoring helpers — compact constructors for the
// data-driven card database. Every card is a pure CardDef; these
// helpers only remove boilerplate (expansion/domain defaults).
// ============================================================
import type {
  ActivatedSpec,
  CardDef,
  CardType,
  DomainId,
  Effect,
  Keyword,
  KeywordId,
  Rarity,
  RiteSpec,
  StaticSpec,
  TargetSpec,
  TriggerSpec,
} from '../types';

export const K = {
  trample: (): Keyword => ({ id: 'trample' }),
  flying: (): Keyword => ({ id: 'flying' }),
  reach: (): Keyword => ({ id: 'reach' }),
  vigilance: (): Keyword => ({ id: 'vigilance' }),
  haste: (): Keyword => ({ id: 'haste' }),
  firstStrike: (): Keyword => ({ id: 'firstStrike' }),
  lifelink: (): Keyword => ({ id: 'lifelink' }),
  deathtouch: (): Keyword => ({ id: 'deathtouch' }),
  guard: (): Keyword => ({ id: 'guard' }),
  cannotBlock: (): Keyword => ({ id: 'cannotBlock' }),
  ward: (x: number): Keyword => ({ id: 'ward', x }),
};

export const T = {
  anyCreature: (): TargetSpec => ({ kind: 'chosen-creature' }),
  oppCreature: (): TargetSpec => ({ kind: 'chosen-creature-opp' }),
  ownCreature: (): TargetSpec => ({ kind: 'chosen-creature-own' }),
  creatureOrChampion: (): TargetSpec => ({ kind: 'chosen-creature-or-champion' }),
  attackingOrBlocking: (): TargetSpec => ({ kind: 'attacking-or-blocking' }),
  attacker: (): TargetSpec => ({ kind: 'chosen-attacker' }),
  anyPermanent: (): TargetSpec => ({ kind: 'chosen-permanent' }),
  oppPermanent: (): TargetSpec => ({ kind: 'chosen-permanent-opp' }),
  self: (): TargetSpec => ({ kind: 'self' }),
  event: (): TargetSpec => ({ kind: 'event' }),
  chosen: (): TargetSpec => ({ kind: 'chosen' }),
  damagedCreature: (): TargetSpec => ({ kind: 'chosen-creature', damaged: true }),
  strongestOpp: (): TargetSpec => ({ kind: 'auto-strongest-opp' }),
};

export interface CardOpts {
  kw?: Keyword[];
  subtypes?: string[];
  colors?: DomainId extends never ? never : import('../types').ColorId[];
  legendary?: boolean;
  effects?: Effect[];
  triggers?: TriggerSpec[];
  activated?: ActivatedSpec[];
  static?: StaticSpec;
  rite?: RiteSpec;
  castCond?: CardDef['castCond'];
}

function base(
  id: string,
  name: string,
  type: CardType,
  domain: DomainId,
  essence: number,
  rarity: Rarity,
  text: string,
  opts: CardOpts = {},
): CardDef {
  const def: CardDef = {
    id,
    name,
    type,
    domain,
    subtypes: opts.subtypes ?? [],
    expansion: 'core',
    essence,
    rarity,
    text,
  };
  if (opts.kw) def.keywords = opts.kw;
  if (opts.colors) def.colors = opts.colors;
  if (opts.legendary) def.legendary = true;
  if (opts.effects) def.effects = opts.effects;
  if (opts.triggers) def.triggers = opts.triggers;
  if (opts.activated) def.activated = opts.activated;
  if (opts.static) def.static = opts.static;
  if (opts.rite) def.rite = opts.rite;
  if (opts.castCond) def.castCond = opts.castCond;
  return def;
}

export function cardFactory(domain: DomainId) {
  return {
    /** Creature */
    C(
      id: string,
      name: string,
      essence: number,
      atk: number,
      hp: number,
      rarity: Rarity,
      text: string,
      opts: CardOpts = {},
    ): CardDef {
      const def = base(id, name, 'creature', domain, essence, rarity, text, opts);
      def.atk = atk;
      def.hp = hp;
      return def;
    },
    /** Temple */
    T(
      id: string,
      name: string,
      essence: number,
      rarity: Rarity,
      text: string,
      opts: CardOpts = {},
    ): CardDef {
      return base(id, name, 'temple', domain, essence, rarity, text, opts);
    },
    /** Intervention (spell) */
    S(
      id: string,
      name: string,
      essence: number,
      rarity: Rarity,
      text: string,
      opts: CardOpts = {},
    ): CardDef {
      return base(id, name, 'intervention', domain, essence, rarity, text, opts);
    },
    /** Rite (countdown permanent) */
    R(
      id: string,
      name: string,
      essence: number,
      rarity: Rarity,
      text: string,
      opts: CardOpts = {},
    ): CardDef {
      return base(id, name, 'rite', domain, essence, rarity, text, opts);
    },
  };
}

/** Convenience: keyword list helper for statics. */
export function kwIds(...ids: KeywordId[]): KeywordId[] {
  return ids;
}

/** countdown rite spec */
export function countdown(interval: 'dawn' | 'dusk', counters: number, final: Effect[], finalText: string): RiteSpec {
  return { model: 'countdown', interval, counters, autoSac: true, final, finalText };
}
