import type {
  GameState,
  Keyword,
  Perm,
  PlayerId,
  PlayerState,
  SovereignPassiveEvent,
  StackItem,
  TriggerSpec,
} from './types';
import { CFG } from './constants';
import { getCard, SOVEREIGN_MAP, CARD_MAP } from './registry';
import { nextRand } from './rng';

// ============================================================
// Shared engine helpers. This module must stay dependency-free
// (types / constants / registry / rng only) so effects, combat,
// sba and engine can all build on it without import cycles.
// The effect interpreter is injected by effects.ts via
// installEffectRunner (dependency inversion for passives).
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

export function sName(s: GameState, player: PlayerId): string {
  const sov = SOVEREIGN_MAP[s.players[player].sovereignId];
  return sov ? sov.name : `Player ${player + 1}`;
}

// ------------------------------------------------------------
// Effective stats: base + buffs + statics (temples / relics / equipment)
// ------------------------------------------------------------

export interface Eff {
  atk: number;
  hp: number;
  kws: Keyword[];
}

export function eff(s: GameState, perm: Perm): Eff {
  const def = getCard(perm.cardId);
  void def;
  let atk = perm.baseAtk;
  let hp = perm.baseHp;
  const kws: Keyword[] = [...perm.baseKw];
  for (const b of perm.buffs) {
    atk += b.atk;
    hp += b.hp;
    kws.push(...b.grantKw);
  }
  for (const p of s.battlefield) {
    if (p.uid === perm.uid) continue;
    if (p.controller !== perm.controller) continue;
    if (p.equipment && p.attachedTo !== perm.uid) continue;
    const pdef = getCard(p.cardId);
    if (!pdef.static) continue;
    const st = pdef.static;
    if (st.subtypes && !st.subtypes.some((sub) => perm.subtypes.includes(sub))) continue;
    atk += st.atk ?? 0;
    hp += st.hp ?? 0;
    if (st.grantKw) kws.push(...st.grantKw);
  }
  return { atk, hp, kws };
}

export function hasKw(e: Eff, id: Keyword['id']): boolean {
  return e.kws.some((k) => k.id === id);
}

export function kwVal(e: Eff, id: Keyword['id']): number {
  const found = e.kws.find((k) => k.id === id);
  return found?.x ?? 0;
}

// ------------------------------------------------------------
// Resources
// ------------------------------------------------------------

export function spendEssence(s: GameState, player: PlayerId, n: number): boolean {
  const p = s.players[player];
  if (p.essence < n) return false;
  p.essence -= n;
  p.tempEssence = Math.max(0, p.tempEssence - n);
  s.stats.stats[player].essenceSpent += n;
  return true;
}

export function spendEcho(s: GameState, player: PlayerId, n: number): boolean {
  const p = s.players[player];
  if (p.echoes < n) return false;
  p.echoes -= n;
  s.stats.stats[player].echoesSpent += n;
  return true;
}

export function gainEssence(s: GameState, player: PlayerId, n: number, temp: boolean): void {
  const p = s.players[player];
  p.essence += n;
  if (temp) p.tempEssence += n;
  log(s, `${sName(s, player)} gains ${n} ${temp ? 'temporary ' : ''}Essence.`, 'effect', player);
}

/** Universal + card Echo generation: caps at 2 gen / turn and 6 storage. */
export function gainEcho(s: GameState, player: PlayerId, n: number, reason: string): number {
  const p = s.players[player];
  let gained = 0;
  for (let i = 0; i < n; i++) {
    if (p.echoGenThisTurn >= CFG.maxEchoGenPerTurn) break;
    if (p.echoes >= CFG.maxEchoes) break;
    p.echoes++;
    p.echoGenThisTurn++;
    gained++;
  }
  if (gained > 0) {
    s.stats.stats[player].echoesGenerated += gained;
    log(s, `${sName(s, player)} gains ${gained} Echo (${reason}).`, 'echo', player);
    fireEvent(s, player, 'echoGained');
  } else if (n > 0) {
    log(s, `${sName(s, player)} would gain an Echo but a cap is reached (${reason}).`, 'echo', player);
  }
  return gained;
}

export function healSovereign(s: GameState, player: PlayerId, n: number): void {
  const p = s.players[player];
  p.health = Math.min(CFG.startingHealth, p.health + n);
  log(s, `${sName(s, player)} heals ${n} (${p.health}/${CFG.startingHealth}).`, 'life', player);
}

export function damageSovereign(
  s: GameState,
  target: PlayerId,
  n: number,
  source?: PlayerId,
  combat = false,
  attackerUid?: number,
): void {
  const p = s.players[target];
  p.health -= n;
  if (source !== undefined) s.stats.stats[source].damageDealtToSovereign += n;
  log(
    s,
    `${source !== undefined ? sName(s, source) : 'Something'} deals ${n} damage to ${sName(s, target)} (${Math.max(0, p.health)} left).`,
    combat ? 'combat' : 'life',
    source,
  );
  // Universal Echo rule B: first combat damage to an opposing Sovereign each turn
  if (combat && source !== undefined && source === other(target)) {
    const sp = s.players[source];
    if (!sp.echoStrikeUsed) {
      sp.echoStrikeUsed = true;
      gainEcho(s, source, 1, 'Sovereign Strike');
    }
    // 'dealtDamageToSovereign' triggers of the attacking creature
    if (attackerUid !== undefined) {
      fireEvent(s, source, 'dealtDamageToSovereign', { permUid: attackerUid });
    }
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
    p.discard.push(c);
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
  p.discard.push(c);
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
    const def = getCard(perm.cardId);
    if (!def.triggers) continue;
    def.triggers.forEach((tr, idx) => {
      if (tr.event !== event) return;
      const key = `trig-${idx}`;
      if (tr.oncePerTurn && perm.usedThisTurn.includes(key)) return;
      if (!checkCond(s, controller, tr)) return;
      if (!canPayTriggerCost(s, controller, tr)) return;
      if (tr.oncePerTurn) perm.usedThisTurn.push(key);
      payTriggerCost(s, controller, tr);
      pushTriggerItem(s, perm, tr, ctx);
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
    if (tr.costEcho && s.players[owner].echoes < tr.costEcho) return;
    if (tr.costHealth && s.players[owner].health <= tr.costHealth) return;
    if (tr.oncePerTurn) died.usedThisTurn.push(key);
    if (tr.costEssence) spendEssence(s, owner, tr.costEssence);
    if (tr.costEcho) spendEcho(s, owner, tr.costEcho);
    if (tr.costHealth) {
      s.players[owner].health -= tr.costHealth;
      log(s, `${sName(s, owner)} pays ${tr.costHealth} Health (${s.players[owner].health}/${CFG.startingHealth} left).`, 'life', owner);
      checkDefeat(s);
      if (s.winner !== null) return;
    }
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
  perm: Perm,
  tr: TriggerSpec,
  ctx?: { permUid?: number },
): void {
  const def = getCard(perm.cardId);
  const item: StackItem = {
    uid: newUid(s),
    kind: 'trigger',
    name: `${def.name} — ${tr.text}`,
    controller: perm.controller,
    cardId: perm.cardId,
    sourceUid: perm.uid,
    targetUids: ctx?.permUid !== undefined ? [ctx.permUid] : [],
    effects: tr.effects,
  };
  s.stack.push(item);
  log(s, `Trigger: ${item.name}`, 'effect', perm.controller);
}

function checkCond(s: GameState, controller: PlayerId, tr: TriggerSpec): boolean {
  switch (tr.cond) {
    case 'creatureDestroyedThisTurn':
      return s.creatureDestroyedThisTurn;
    case 'control3Creatures':
      return myCreatures(s, controller).length >= 3;
    case 'control4Creatures':
      return myCreatures(s, controller).length >= 4;
    case 'control5Creatures':
      return myCreatures(s, controller).length >= 5;
    default:
      return true;
  }
}

/** Can the player afford a trigger's full cost (Essence, Echoes, Health)? */
function canPayTriggerCost(s: GameState, controller: PlayerId, tr: TriggerSpec): boolean {
  if (tr.costEssence && s.players[controller].essence < tr.costEssence) return false;
  if (tr.costEcho && s.players[controller].echoes < tr.costEcho) return false;
  if (tr.costHealth && s.players[controller].health <= tr.costHealth) return false; // never lethal
  return true;
}

function payTriggerCost(s: GameState, controller: PlayerId, tr: TriggerSpec): void {
  if (tr.costEssence) spendEssence(s, controller, tr.costEssence);
  if (tr.costEcho) spendEcho(s, controller, tr.costEcho);
  if (tr.costHealth) {
    const p = s.players[controller];
    p.health -= tr.costHealth;
    log(s, `${sName(s, controller)} pays ${tr.costHealth} Health (${p.health}/${CFG.startingHealth} left).`, 'life', controller);
    checkDefeat(s);
  }
}

// ------------------------------------------------------------
// Sovereign passives (data-driven, resolved immediately)
// ------------------------------------------------------------

/** Effect interpreter injected by effects.ts (avoids an import cycle). */
export type EffectRunner = (s: GameState, item: StackItem, controller: PlayerId) => void;
let effectRunner: EffectRunner | null = null;

export function installEffectRunner(fn: EffectRunner): void {
  effectRunner = fn;
}

/**
 * Fire a Sovereign passive. The passive spec is pure data on the Sovereign
 * definition (event, condition, optional cost, shared Effects). Passives
 * resolve immediately — Sovereign Abilities are identity abilities, not
 * stackable spells. Adding a Sovereign with a new passive requires no
 * engine change: only a new data entry.
 */
export function fireSovereignPassive(
  s: GameState,
  player: PlayerId,
  event: SovereignPassiveEvent,
  ctx?: { permUid?: number; cardId?: string; selfCaused?: boolean },
): void {
  const p = s.players[player];
  const sov = SOVEREIGN_MAP[p.sovereignId];
  if (!sov) return;
  const passive = sov.passive;
  if (passive.event !== event) return;
  if (passive.oncePerTurn && p.passiveUsed.includes(passive.id)) return;
  // firing conditions
  if (passive.cond) {
    if (passive.cond.selfCaused && !ctx?.selfCaused) return;
    if (passive.cond.minEssenceCost !== undefined) {
      let cost = -1;
      if (ctx?.cardId) cost = getCard(ctx.cardId).essence;
      else if (ctx?.permUid !== undefined) {
        const perm = getPerm(s, ctx.permUid);
        if (perm) cost = getCard(perm.cardId).essence;
      }
      if (cost < passive.cond.minEssenceCost) return;
    }
    if (passive.cond.control3Creatures && myCreatures(s, player).length < 3) return;
  }
  if (passive.costEssence && p.essence < passive.costEssence) return;
  if (passive.oncePerTurn) p.passiveUsed.push(passive.id);
  if (passive.costEssence) spendEssence(s, player, passive.costEssence);
  if (passive.effects.length === 0) return;
  const item: StackItem = {
    uid: newUid(s),
    kind: 'trigger',
    name: `${sov.name} — ${passive.name}`,
    controller: player,
    cardId: sov.id,
    sourceUid: ctx?.permUid,
    targetUids: ctx?.permUid !== undefined ? [ctx.permUid] : [],
    effects: passive.effects,
  };
  log(s, `Sovereign Ability: ${passive.name} (${sov.name}).`, 'effect', player);
  if (!effectRunner) throw new Error('Effect runner not installed (import effects.ts)');
  effectRunner(s, item, player);
}

// ------------------------------------------------------------
// Damage application to permanents (Aegis shield absorption first)
// ------------------------------------------------------------

/** Apply n damage to a permanent: Aegis shields absorb first, the rest is
 *  marked. Returns the damage actually marked (post-shield). Callers keep
 *  responsibility for lastDamager / deathTouched bookkeeping. */
export function markPermDamage(perm: Perm, n: number): number {
  if (n <= 0) return 0;
  let through = n;
  if (perm.shield > 0) {
    const absorbed = Math.min(perm.shield, through);
    perm.shield -= absorbed;
    through -= absorbed;
  }
  if (through > 0) perm.markedDamage += through;
  return through;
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
  // detach equipment attached to this creature (equipment stays on battlefield)
  for (const e of s.battlefield) {
    if (e.attachedTo === perm.uid) e.attachedTo = undefined;
  }
  s.battlefield = s.battlefield.filter((p) => p.uid !== perm.uid);
  const owner = perm.owner;
  const p = s.players[owner];
  if (perm.cameFrom === 'effect' && perm.cardId.startsWith('TKN-')) {
    log(s, `${def.name} token is destroyed.`, 'combat', owner);
  } else if (cause.sacrifice) {
    p.discard.push({ uid: perm.uid, cardId: perm.cardId, owner });
    log(s, `${def.name} is sacrificed.`, 'action', owner);
  } else {
    p.discard.push({ uid: perm.uid, cardId: perm.cardId, owner });
    log(s, `${def.name} is destroyed.`, 'combat', owner);
  }
  if (perm.type === 'creature') {
    s.creatureDestroyedThisTurn = true;
    s.stats.stats[owner].creaturesLost++;
    if (cause.by !== undefined && cause.by !== owner) {
      s.stats.stats[cause.by].creaturesKilled++;
    }
    // Universal Echo rule A: Fallen Presence — first opposing destruction
    // of one of your creatures each turn grants you an Echo.
    if (
      !cause.sacrifice &&
      cause.by !== undefined &&
      cause.by === other(owner) &&
      !p.echoFallenUsed
    ) {
      p.echoFallenUsed = true;
      gainEcho(s, owner, 1, 'Fallen Presence');
    }
    // Sovereign passive of the owner (e.g. Toll of the Last Silence) — the
    // toll only pays on deaths the player's own hand caused (sacrifices and
    // own effects); opponent-caused deaths pay the universal rule instead
    fireSovereignPassive(s, owner, 'ownCreatureDied', {
      permUid: perm.uid,
      selfCaused: (cause.by !== undefined && cause.by === owner) || !!cause.sacrifice,
    });
    // 'died' triggers of the destroyed perm itself
    pushDiedTrigger(s, perm);
    // other permanents' triggers
    fireEvent(s, owner, 'allyDied', { permUid: perm.uid });
    fireEvent(s, other(owner), 'enemyCreatureDied', { permUid: perm.uid });
    if (cause.inCombat && cause.attackerUid !== undefined) {
      const attacker = getPerm(s, cause.attackerUid);
      if (attacker && attacker.type === 'creature') {
        const atkController = attacker.controller;
        fireEvent(s, atkController, 'combatKill', { permUid: attacker.uid });
        fireEvent(s, atkController, 'anyCombatKill', { permUid: attacker.uid });
        // Sovereign passive of the attacking player (e.g. Bloodshed)
        fireSovereignPassive(s, atkController, 'ownCombatKill', { permUid: attacker.uid });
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
// Player state (Sovereign Zone)
// ------------------------------------------------------------

export function emptyPlayerState(
  id: PlayerId,
  sovereignId: string,
  deck: { uid: number; cardId: string; owner: PlayerId }[],
): PlayerState {
  return {
    id,
    sovereignId,
    health: CFG.startingHealth,
    dawns: 0,
    maxEssence: CFG.startingEssence, // starting Essence available before the first Dawn
    essence: CFG.startingEssence,
    tempEssence: 0,
    echoes: 0,
    echoGenThisTurn: 0,
    deck,
    hand: [],
    discard: [],
    exile: [],
    passed: false,
    echoFallenUsed: false,
    echoStrikeUsed: false,
    powerUsed: false,
    passiveUsed: [],
    lost: false,
  };
}

/** Token card map lookup (tokens are registered in the registry, not the card pool). */
export function isTokenCard(cardId: string): boolean {
  return !!CARD_MAP[cardId] && cardId.startsWith('TKN-');
}
