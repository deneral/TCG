import type {
  CardDef,
  GameState,
  Keyword,
  Perm,
  PlayerId,
  PlayerState,
  ChampionState,
  StackItem,
  TriggerSpec,
  TargetSpec,
} from './types';
import { CFG, maxEssenceForTurn } from './constants';
import { getCard, CARD_MAP } from './registry';
import { nextRand } from './rng';

// ============================================================
// Shared engine helpers. This module must stay dependency-free
// (types / constants / registry / rng only) so effects, battle,
// sba and engine can all build on it without import cycles.
// The effect interpreter is injected by effects.ts via
// installEffectRunner (dependency inversion for triggers).
// ============================================================

export const other = (p: PlayerId): PlayerId => (p === 0 ? 1 : 0);

export function log(
  s: GameState,
  text: string,
  kind: GameState['log'][number]['kind'] = 'action',
  player?: PlayerId,
): void {
  if (s.config.silent) return;
  s.log.push({ turn: s.turn, text, kind, player });
}

export function rand(s: GameState): number {
  const { value, next } = nextRand(s.rngSeed);
  s.rngSeed = next;
  return value;
}

export function newUid(s: GameState): number {
  return ++s.uidCounter;
}

export function getPerm(s: GameState, uid: number): Perm | undefined {
  return s.battlefield.find((p) => p.uid === uid);
}

export function myPerms(s: GameState, player: PlayerId): Perm[] {
  return s.battlefield.filter((p) => p.controller === player);
}

export function myCreatures(s: GameState, player: PlayerId): Perm[] {
  return s.battlefield.filter((p) => p.controller === player && p.type === 'creature');
}

export function myTemples(s: GameState, player: PlayerId): Perm[] {
  return s.battlefield.filter((p) => p.controller === player && p.type === 'temple');
}

// ------------------------------------------------------------
// The Champion zone
// ------------------------------------------------------------

/** The player's Champion state (never undefined after game creation). */
export function championOf(s: GameState, player: PlayerId): ChampionState {
  return s.players[player].champion;
}

/** The card definition commanding a player's deck. */
export function championDefOf(s: GameState, player: PlayerId): CardDef {
  return getCard(s.players[player].champion.cardId);
}

/** Player display name: the Champion creature's name. */
export function sName(s: GameState, player: PlayerId): string {
  const def = CARD_MAP[s.players[player].champion.cardId];
  return def ? def.name : `Player ${player + 1}`;
}

/** True when a uid belongs to a Champion in the command zone (not the battlefield). */
export function isChampionUid(s: GameState, uid: number): boolean {
  return s.players.some((p) => p.champion.uid === uid);
}

// ------------------------------------------------------------
// Effective stats: base + buffs + statics (temples — and the
// controller's Champion, commanding from the Champion zone)
// ------------------------------------------------------------

export interface Eff {
  atk: number;
  hp: number;
  kws: Keyword[];
}

/** Apply a static spec to a perm if its subtype / keyword filters match.
 * Mutates the accumulators. */
function applyStatic(
  st: { atk?: number; hp?: number; grantKw?: Keyword[]; subtypes?: string[]; hasKw?: import('./types').KeywordId[] },
  perm: Perm,
  kws: Keyword[],
  acc: { atk: number; hp: number },
): void {
  if (st.subtypes && !st.subtypes.some((sub) => perm.subtypes.includes(sub))) return;
  if (st.hasKw && !st.hasKw.some((k) => kws.some((own) => own.id === k))) return;
  acc.atk += st.atk ?? 0;
  acc.hp += st.hp ?? 0;
  if (st.grantKw) kws.push(...st.grantKw);
}

export function eff(s: GameState, perm: Perm): Eff {
  const acc = { atk: perm.baseAtk, hp: perm.baseHp };
  const kws: Keyword[] = [...perm.baseKw];
  for (const b of perm.buffs) {
    acc.atk += b.atk;
    acc.hp += b.hp;
    kws.push(...b.grantKw);
  }
  for (const p of s.battlefield) {
    if (p.uid === perm.uid) continue;
    if (p.controller !== perm.controller) continue;
    const pdef = getCard(p.cardId);
    if (!pdef.static) continue;
    applyStatic(pdef.static, perm, kws, acc);
  }
  // Champion statics: a Champion's passive/static effects are
  // permanently active for its controller. The Champion is not on the
  // battlefield, so its bonuses apply to every matching creature its
  // controller owns (there is no "other creatures" self-exclusion).
  for (const p of s.players) {
    if (p.id !== perm.controller) continue;
    const champDef = CARD_MAP[p.champion.cardId];
    if (!champDef || !champDef.static) continue;
    applyStatic(champDef.static, perm, kws, acc);
  }
  return { atk: acc.atk, hp: acc.hp, kws };
}

export function hasKw(e: Eff, id: Keyword['id']): boolean {
  return e.kws.some((k) => k.id === id);
}

export function kwVal(e: Eff, id: Keyword['id']): number {
  const found = e.kws.find((k) => k.id === id);
  return found?.x ?? 0;
}

// ------------------------------------------------------------
// Resources — Essence is the only resource
// ------------------------------------------------------------

export function spendEssence(s: GameState, player: PlayerId, n: number): boolean {
  const p = s.players[player];
  if (p.essence < n) return false;
  p.essence -= n;
  p.tempEssence = Math.max(0, p.tempEssence - n);
  s.stats.stats[player].essenceSpent += n;
  return true;
}

export function gainEssence(s: GameState, player: PlayerId, n: number, temp: boolean): void {
  const p = s.players[player];
  p.essence += n;
  if (temp) p.tempEssence += n;
  log(s, `${sName(s, player)} gains ${n} ${temp ? 'temporary ' : ''}Essence.`, 'effect', player);
}

/** The player's current maximum Essence: curve + permanent ramp, hard-capped. */
export function effectiveMaxEssence(p: PlayerState): number {
  return Math.min(CFG.maxEssence, maxEssenceForTurn(p.dawns) + p.essenceBonus);
}

/** Permanent Essence ramp (Roots of the World & friends): raises the
 * player's maximum Essence by n forever (still capped at CFG.maxEssence)
 * and tops up the same amount this turn. */
export function applyEssenceRamp(s: GameState, player: PlayerId, n: number): void {
  const p = s.players[player];
  p.essenceBonus += n;
  const oldMax = p.maxEssence;
  // monotonic: never lowers an (artificial or future) higher maximum
  p.maxEssence = Math.max(p.maxEssence, effectiveMaxEssence(p));
  const base = p.essence - p.tempEssence; // permanent portion of current Essence
  const add = Math.max(0, Math.min(p.maxEssence - base, n));
  if (add > 0) p.essence += add;
  log(
    s,
    `${sName(s, player)}'s maximum Essence increases to ${p.maxEssence}${p.maxEssence === oldMax ? ' (already at the cap)' : ` (was ${oldMax})`}.`,
    'effect',
    player,
  );
}

export function healChampion(s: GameState, player: PlayerId, n: number): void {
  const p = s.players[player];
  p.health = Math.min(CFG.startingHealth, p.health + n);
  log(s, `${sName(s, player)} heals ${n} (${p.health}/${CFG.startingHealth}).`, 'life', player);
}

export function damageChampion(
  s: GameState,
  target: PlayerId,
  n: number,
  source?: PlayerId,
  combat = false,
  attackerUid?: number,
): void {
  const p = s.players[target];
  p.health -= n;
  if (source !== undefined) s.stats.stats[source].damageDealtToChampion += n;
  log(
    s,
    `${source !== undefined ? sName(s, source) : 'Something'} deals ${n} damage to ${sName(s, target)} (${Math.max(0, p.health)} left).`,
    combat ? 'battle' : 'life',
    source,
  );
  // 'dealtDamageToChampion' triggers of the attacking creature
  if (combat && source !== undefined && source === other(target) && attackerUid !== undefined) {
    fireEvent(s, source, 'dealtDamageToChampion', { permUid: attackerUid });
  }
  checkDefeat(s);
}

// ------------------------------------------------------------
// Zones
// ------------------------------------------------------------

export function drawCards(s: GameState, player: PlayerId, n: number): void {
  const p = s.players[player];
  for (let i = 0; i < n; i++) {
    if (p.deck.length === 0) {
      p.lost = true;
      log(s, `${sName(s, player)} tries to draw from an empty deck and loses.`, 'error', player);
      checkDefeat(s);
      return;
    }
    const c = p.deck.shift()!;
    p.hand.push(c);
    s.stats.stats[player].cardsDrawn++;
  }
  log(s, `${sName(s, player)} draws ${n} card${n > 1 ? 's' : ''}.`, 'action', player);
}

export function discardRandomCards(s: GameState, player: PlayerId, n: number): void {
  const p = s.players[player];
  for (let i = 0; i < n; i++) {
    if (p.hand.length === 0) return;
    const idx = Math.floor(rand(s) * p.hand.length);
    const c = p.hand.splice(idx, 1)[0];
    p.graveyard.push(c);
    log(s, `${sName(s, player)} discards ${getCard(c.cardId).name} at random.`, 'action', player);
  }
}

/** Auto-discard helper (worst = highest Essence cost) for "may" effects. */
export function discardWorstCard(s: GameState, player: PlayerId): boolean {
  const p = s.players[player];
  if (p.hand.length === 0) return false;
  let worst = 0;
  for (let i = 1; i < p.hand.length; i++) {
    if (getCard(p.hand[i].cardId).essence > getCard(p.hand[worst].cardId).essence) worst = i;
  }
  const c = p.hand.splice(worst, 1)[0];
  p.graveyard.push(c);
  log(s, `${sName(s, player)} discards ${getCard(c.cardId).name}.`, 'action', player);
  return true;
}

// ------------------------------------------------------------
// Trigger engine (event-driven architecture)
// ------------------------------------------------------------

/**
 * Fire a trigger event: collect matching trigger specs from permanents the
 * player controls and push them onto the Stack. Triggered abilities
 * resolve through the Stack.
 *
 * Champion zone: triggers explicitly marked `championZone: true` on the
 * player's CHAMPION card also fire from the Champion zone —
 * battlefield-dependent triggers never do unless the card says so.
 */
export function fireEvent(
  s: GameState,
  controller: PlayerId,
  event: TriggerSpec['event'],
  ctx?: { permUid?: number },
  excludeUid?: number,
): void {
  for (const perm of s.battlefield) {
    if (perm.controller !== controller) continue;
    if (excludeUid !== undefined && perm.uid === excludeUid) continue;
    // 'anyCreatureDied' never fires for the permanent that died itself
    if (event === 'anyCreatureDied' && ctx?.permUid === perm.uid) continue;
    const def = getCard(perm.cardId);
    if (!def.triggers) continue;
    def.triggers.forEach((tr, idx) => {
      if (tr.event !== event) return;
      const key = `trig-${idx}`;
      if (tr.oncePerTurn && perm.usedThisTurn.includes(key)) return;
      if (!checkCond(s, controller, tr, ctx)) return;
      if (tr.costEssence && s.players[controller].essence < tr.costEssence) return;
      if (tr.oncePerTurn) perm.usedThisTurn.push(key);
      if (tr.costEssence) spendEssence(s, controller, tr.costEssence);
      pushTriggerItem(s, def, perm.uid, controller, tr, ctx, false);
    });
  }
  // Champion-zone triggers: only triggers explicitly designed to
  // function from the Champion zone fire there.
  const champ = s.players[controller].champion;
  const champDef = CARD_MAP[champ.cardId];
  if (champDef?.triggers) {
    champDef.triggers.forEach((tr, idx) => {
      if (tr.event !== event) return;
      if (!tr.championZone) return;
      const key = `champ-trig-${idx}`;
      if (tr.oncePerTurn && champ.usedThisTurn.includes(key)) return;
      if (!checkCond(s, controller, tr, ctx)) return;
      if (tr.costEssence && s.players[controller].essence < tr.costEssence) return;
      if (tr.oncePerTurn) champ.usedThisTurn.push(key);
      if (tr.costEssence) spendEssence(s, controller, tr.costEssence);
      pushTriggerItem(s, champDef, champ.uid, controller, tr, ctx, true);
    });
  }
}

/** Used for 'died' triggers whose source has already left the battlefield. */
export function pushDiedTrigger(s: GameState, died: Perm): void {
  const def = getCard(died.cardId);
  if (!def.triggers) return;
  const owner = died.owner;
  def.triggers.forEach((tr, idx) => {
    if (tr.event !== 'died') return;
    const key = `trig-${idx}`;
    if (tr.oncePerTurn && died.usedThisTurn.includes(key)) return;
    if (tr.costEssence && s.players[owner].essence < tr.costEssence) return;
    if (tr.oncePerTurn) died.usedThisTurn.push(key);
    if (tr.costEssence) spendEssence(s, owner, tr.costEssence);
    const item: StackItem = {
      uid: newUid(s),
      kind: 'trigger',
      name: `${def.name} — ${tr.text}`,
      controller: owner,
      cardId: died.cardId,
      sourceUid: died.uid,
      targetUids: [],
      effects: tr.effects,
    };
    s.stack.push(item);
    log(s, `Trigger: ${item.name}`, 'effect', owner);
  });
}

function pushTriggerItem(
  s: GameState,
  def: CardDef,
  sourceUid: number,
  controller: PlayerId,
  tr: TriggerSpec,
  ctx?: { permUid?: number },
  fromChampion = false,
): void {
  const item: StackItem = {
    uid: newUid(s),
    kind: 'trigger',
    name: `${def.name} — ${tr.text}`,
    controller,
    cardId: def.id,
    sourceUid,
    fromChampion,
    targetUids: ctx?.permUid !== undefined ? [ctx.permUid] : [],
    effects: tr.effects,
  };
  s.stack.push(item);
  log(s, `Trigger: ${item.name}${fromChampion ? ' (Champion zone)' : ''}`, 'effect', controller);
}

function checkCond(
  s: GameState,
  controller: PlayerId,
  tr: TriggerSpec,
  ctx?: { permUid?: number },
): boolean {
  switch (tr.cond) {
    case 'creatureDestroyedThisTurn':
      return s.creatureDestroyedThisTurn;
    case 'control3Creatures':
      return myCreatures(s, controller).length >= 3;
    case 'graveyardHasCreature':
      return s.players[controller].graveyard.some((c) => getCard(c.cardId).type === 'creature');
    case 'summonedCost4': {
      const summoned = ctx?.permUid !== undefined ? getPerm(s, ctx.permUid) : undefined;
      return !!summoned && getCard(summoned.cardId).essence >= 4;
    }
    case 'summonedHasHaste': {
      const summoned = ctx?.permUid !== undefined ? getPerm(s, ctx.permUid) : undefined;
      return !!summoned && summoned.type === 'creature' && hasKw(eff(s, summoned), 'haste');
    }
    default:
      return true;
  }
}

// ------------------------------------------------------------
// Destroy / sacrifice / battlefield removal
// ------------------------------------------------------------

export interface DeathCause {
  by?: PlayerId; // who caused the destruction
  inCombat?: boolean;
  sacrifice?: boolean;
  attackerUid?: number; // creature that dealt the lethal combat damage
}

export function destroyPerm(s: GameState, perm: Perm, cause: DeathCause): void {
  if (!s.battlefield.includes(perm)) return;
  const def = getCard(perm.cardId);
  s.battlefield = s.battlefield.filter((p) => p.uid !== perm.uid);
  const owner = perm.owner;
  const p = s.players[owner];
  if (perm.cameFrom === 'effect' && perm.cardId.startsWith('TKN-')) {
    log(s, `${def.name} token is destroyed.`, 'battle', owner);
  } else if (cause.sacrifice) {
    p.graveyard.push({ uid: perm.uid, cardId: perm.cardId, owner });
    log(s, `${def.name} is sacrificed.`, 'action', owner);
  } else {
    p.graveyard.push({ uid: perm.uid, cardId: perm.cardId, owner });
    log(s, `${def.name} is destroyed.`, 'battle', owner);
  }
  if (perm.type === 'creature') {
    s.creatureDestroyedThisTurn = true;
    s.stats.stats[owner].creaturesLost++;
    if (cause.by !== undefined && cause.by !== owner) {
      s.stats.stats[cause.by].creaturesKilled++;
    }
    // pending Bloodbrand mark: the marked creature dies this turn
    if (perm.deathMark) {
      const marker = perm.deathMark.by;
      const victim = other(marker);
      damageChampion(s, victim, perm.deathMark.dmg, marker);
      perm.deathMark = undefined;
    }
    // 'died' triggers of the destroyed perm itself
    pushDiedTrigger(s, perm);
    // other permanents' triggers
    fireEvent(s, owner, 'allyDied', { permUid: perm.uid });
    fireEvent(s, other(owner), 'enemyCreatureDied', { permUid: perm.uid });
    fireEvent(s, owner, 'anyCreatureDied', { permUid: perm.uid });
    fireEvent(s, other(owner), 'anyCreatureDied', { permUid: perm.uid });
    if (cause.inCombat && cause.attackerUid !== undefined) {
      const attacker = getPerm(s, cause.attackerUid);
      if (attacker && attacker.type === 'creature') {
        const atkController = attacker.controller;
        fireEvent(s, atkController, 'combatKill', { permUid: attacker.uid });
        fireEvent(s, atkController, 'anyCombatKill', { permUid: attacker.uid });
      }
    }
  }
}

// ------------------------------------------------------------
// Defeat
// ------------------------------------------------------------

export function checkDefeat(s: GameState): void {
  const a = s.players[0];
  const b = s.players[1];
  if (a.health <= 0 && !a.lost) a.lost = true;
  if (b.health <= 0 && !b.lost) b.lost = true;
  let winner: PlayerId | 'draw' | null = null;
  if (a.lost && b.lost) winner = 'draw';
  else if (a.lost) winner = 1;
  else if (b.lost) winner = 0;
  if (winner !== null && s.winner === null) {
    s.winner = winner;
    s.phase = 'gameover';
    s.pending = null;
    s.stack = [];
    s.stats.winner = winner;
    s.stats.turns = s.turn;
    s.stats.finalHealth = [Math.max(0, a.health), Math.max(0, b.health)];
    log(
      s,
      `Game over after ${s.turn} turns: ${winner === 'draw' ? 'the game is a draw' : `${sName(s, winner as PlayerId)} wins`}.`,
      'phase',
    );
  }
}

// ------------------------------------------------------------
// Player state (Champion zone)
// ------------------------------------------------------------

export function emptyPlayerState(
  id: PlayerId,
  championCardId: string,
  championUid: number,
  deck: { uid: number; cardId: string; owner: PlayerId }[],
): PlayerState {
  return {
    id,
    champion: {
      cardId: championCardId,
      uid: championUid,
      exhausted: false,
      usedThisTurn: [],
    },
    health: CFG.startingHealth,
    dawns: 0,
    maxEssence: CFG.startingEssence, // Essence available before the first turn
    essence: CFG.startingEssence,
    tempEssence: 0,
    essenceBonus: 0,
    deck,
    hand: [],
    graveyard: [],
    exile: [],
    passed: false,
    lost: false,
    mulligans: 0,
    mulliganKept: false,
  };
}

/** Token card map lookup (tokens are registered in the registry, not the card pool). */
export function isTokenCard(cardId: string): boolean {
  return !!CARD_MAP[cardId] && cardId.startsWith('TKN-');
}

/** Re-exported for harness ergonomics. */
export type { TargetSpec };
