import type {
  CardDef,
  CombatAssignment,
  GameAction,
  GameConfig,
  GameState,
  Perm,
  PlayerId,
  StackItem,
  TargetSpec,
} from './types';
import { CFG } from './constants';
import { getCard, SOVEREIGN_MAP, validateRegistryOnce } from './registry';
import { shuffleInPlace } from './rng';
import {
  eff,
  hasKw,
  log,
  newUid,
  other,
  getPerm,
  myCreatures,
  myTemples,
  spendEssence,
  spendEcho,
  sName,
  fireEvent,
  fireSovereignPassive,
  checkDefeat,
  drawCards,
  emptyPlayerState,
} from './core';
import { runEffects, summonPerm, resolveAscendantPower, wardCostFor } from './effects';
import { runSBA } from './sba';
import {
  canAttack,
  canBlock,
  guardCreatures,
  validateAttackers,
  resolveDamageStep,
  orderBlockers,
  challengeViolation,
} from './combat';

// ============================================================
// Echoes of Eternity — rules engine
// Turn structure: Creation → Combat → Dawn (turn ending).
// Creation: the active player casts any card; the opponent may cast Miracles.
// Combat: attackers/blockers are declared; both players may cast Miracles.
// Dawn: the turn-ending response window; both players may cast Miracles.
// Deterministic: same (initial state, actions, seed) → same game.
// ============================================================

const CHOSEN_FAMILY = new Set<string>([
  'chosen-creature',
  'chosen-creature-opp',
  'chosen-creature-own',
  'chosen-creature-or-sovereign',
  'attacking-or-blocking',
  'chosen-attacker',
  'chosen-permanent',
  'chosen-permanent-opp',
  'chosen', // BUG-2026-08 fix: plain 'chosen' specs (Smite the Weak, Purge the Profane) never required a target
]);

/** Target requirement of a spell: first effect with a chosen-family target. */
export function castTargetRequirement(def: CardDef): TargetSpec | null {
  for (const e of def.effects ?? []) {
    const spec = (e as { target?: TargetSpec }).target;
    if (spec && CHOSEN_FAMILY.has(spec.kind)) return spec;
  }
  for (const tr of def.triggers ?? []) {
    if (tr.event !== 'summoned') continue;
    for (const e of tr.effects) {
      const spec = (e as { target?: TargetSpec }).target;
      if (spec && CHOSEN_FAMILY.has(spec.kind)) return spec;
    }
  }
  return null;
}

export function counterTargetNeeded(def: CardDef): 'miracle' | 'any' | null {
  if ((def.effects ?? []).some((e) => e.t === 'counter')) {
    return def.counterRestriction === 'miracle' ? 'miracle' : 'any';
  }
  return null;
}

// ------------------------------------------------------------
// Game creation
// ------------------------------------------------------------

function emptyStats() {
  return {
    essenceSpent: 0,
    essenceTotal: 0,
    echoesGenerated: 0,
    echoesSpent: 0,
    cardsDrawn: 0,
    creaturesLost: 0,
    creaturesKilled: 0,
    powers: 0,
    spellsCast: 0,
    interventionsCast: 0,
    damageDealtToSovereign: 0,
  };
}

export const MAX_TURNS = 60;

export function createGame(cfg: GameConfig): GameState {
  validateRegistryOnce();
  let uid = 1;
  const deckA = cfg.deckA.map((cardId) => ({ uid: uid++, cardId, owner: 0 as PlayerId }));
  const deckB = cfg.deckB.map((cardId) => ({ uid: uid++, cardId, owner: 1 as PlayerId }));
  shuffleInPlace(deckA, randWithSeed(cfg.seed * 2));
  shuffleInPlace(deckB, randWithSeed(cfg.seed * 2 + 1));

  function randWithSeed(seed: number): () => number {
    let cur = seed >>> 0;
    return () => {
      cur = (cur + 0x6d2b79f5) | 0;
      let r = cur;
      r = Math.imul(r ^ (r >>> 15), r | 1);
      r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  }

  const startingPlayer: PlayerId =
    cfg.startingPlayer !== undefined && cfg.startingPlayer !== 'random'
      ? cfg.startingPlayer
      : cfg.seed % 2 === 0
        ? 0
        : 1;

  const s: GameState = {
    players: [emptyPlayerState(0, cfg.sovereignA, deckA), emptyPlayerState(1, cfg.sovereignB, deckB)],
    turn: 0,
    active: startingPlayer,
    phase: 'creation',
    step: 'turn-start',
    stack: [],
    battlefield: [],
    log: [],
    rngSeed: (cfg.seed >>> 0) || 1,
    uidCounter: 1000,
    scheduled: [],
    pending: null,
    priority: null,
    winner: null,
    creatureDestroyedThisTurn: false,
    stats: {
      winner: null,
      startingPlayer,
      turns: 0,
      finalHealth: [CFG.startingHealth, CFG.startingHealth],
      stats: [emptyStats(), emptyStats()],
      keyEvents: [],
    },
    config: {
      startingPlayer,
      humanPlayer: cfg.humanPlayer,
      vsAi: cfg.vsAi,
      silent: cfg.silent,
    },
  };

  // starting hands (5 cards each)
  for (const p of s.players) {
    for (let i = 0; i < CFG.startingHand; i++) {
      if (p.deck.length > 0) {
        const c = p.deck.shift()!;
        p.hand.push(c);
        s.stats.stats[p.id].cardsDrawn++;
      }
    }
  }
  log(s, `${sName(s, 0)} vs ${sName(s, 1)}. ${sName(s, startingPlayer)} starts.`, 'phase');
  advanceUntilDecision(s);
  return s;
}

// ------------------------------------------------------------
// Action dispatch
// ------------------------------------------------------------

export function applyAction(
  prev: GameState,
  action: GameAction,
  opts?: { inPlace?: boolean },
): GameState {
  if (prev.winner !== null) return prev;
  const s: GameState = opts?.inPlace ? prev : structuredClone(prev);
  try {
    switch (action.t) {
      case 'pass':
        handlePass(s);
        break;
      case 'concede':
        s.players[action.player].lost = true;
        checkDefeat(s);
        break;
      case 'playCard':
        doPlayCard(s, action);
        break;
      case 'activate':
        doActivate(s, action);
        break;
      case 'power':
        doPower(s);
        break;
      case 'attackers':
        doAttackers(s, action.attacks);
        break;
      case 'blockers':
        doBlockers(s, action.blocks);
        break;
      case 'discard-dawn':
        doDiscardDawn(s, action.cardUids);
        break;
      case 'proceed':
        break;
    }
  } catch (err) {
    // illegal actions leave the state untouched (cloned mode)
    if (opts?.inPlace) {
      return prev;
    }
    log(s, `Illegal action: ${(err as Error).message}`, 'error');
    return prev;
  }
  advanceUntilDecision(s);
  return s;
}

// ------------------------------------------------------------
// Priority & stack
// ------------------------------------------------------------

function openWindow(s: GameState, label: string): void {
  s.players[0].passed = false;
  s.players[1].passed = false;
  s.pending = { kind: 'priority', player: s.active, prompt: label };
  s.priority = s.active;
  log(s, `— ${label} —`, 'phase');
}

function handlePass(s: GameState): void {
  if (s.pending?.kind !== 'priority') throw new Error('No priority window open');
  const actor = s.pending.player;
  s.players[actor].passed = true;
  const opp = other(actor);
  if (!s.players[opp].passed) {
    s.pending.player = opp;
    s.priority = opp;
    return;
  }
  // both players passed consecutively
  s.pending = null;
  if (s.stack.length > 0) {
    resolveTop(s);
    runSBA(s);
    if (s.winner !== null) return;
    openWindow(s, 'Response window');
  } else {
    stepForward(s);
  }
}

function stepForward(s: GameState): void {
  switch (s.phase) {
    case 'creation':
      s.phase = 'combat';
      s.step = 'before-combat';
      break;
    case 'combat':
      switch (s.step) {
        case 'before-combat':
          s.step = 'declare-attackers';
          break;
        case 'attackers-response':
          s.step = 'declare-blockers';
          break;
        case 'blockers-response':
          s.step = 'pre-normal-damage';
          break;
        case 'pre-normal-damage':
          s.step = 'normal-damage';
          break;
        case 'post-combat':
          s.combat = undefined;
          s.phase = 'dawn';
          s.step = undefined;
          break;
        default:
          throw new Error(`Unexpected combat step ${s.step}`);
      }
      break;
    case 'dawn':
      // the Dawn response window closed (both players passed): run end-of-turn upkeep
      if (s.step === 'dawn-window') s.step = 'dawn-end';
      break;
    default:
      break;
  }
}

function resolveTop(s: GameState): void {
  const item = s.stack.pop()!;
  resolveItem(s, item);
}

/** Resolve the whole stack without player interaction (Creation / Dawn triggers). */
function resolveStackNow(s: GameState): void {
  let guard = 0;
  while (s.stack.length > 0 && s.winner === null && guard++ < 200) {
    resolveTop(s);
    runSBA(s);
  }
}

function resolveItem(s: GameState, item: StackItem): void {
  switch (item.kind) {
    case 'spell': {
      const def = getCard(item.cardId!);
      if (def.type === 'creature' || def.type === 'temple' || def.type === 'relic' || def.type === 'ritual') {
        summonPerm(s, item);
      } else {
        runEffects(s, item, item.controller);
        if (item.castCard) s.players[item.controller].discard.push(item.castCard);
      }
      break;
    }
    case 'ability':
    case 'trigger':
      runEffects(s, item, item.controller);
      break;
    case 'power':
      resolveAscendantPower(s, item);
      break;
  }
}

// ------------------------------------------------------------
// The advance loop — automatic progression to the next decision
// ------------------------------------------------------------

function advanceUntilDecision(s: GameState): void {
  let guard = 0;
  checkDefeat(s);
  while (s.winner === null && !s.pending && guard++ < 400) {
    switch (s.phase) {
      case 'creation':
        if (s.step === 'turn-start') {
          // automatic turn beginning: Essence, un-exhaust, Creation triggers, draw
          beginTurn(s);
        } else {
          openWindow(s, `Creation — turn ${s.turn} (${sName(s, s.active)})`);
        }
        break;
      case 'combat':
        combatAuto(s);
        break;
      case 'dawn':
        dawnAuto(s);
        break;
      default:
        return;
    }
  }
}

function combatAuto(s: GameState): void {
  switch (s.step) {
    case 'before-combat':
      openWindow(s, 'Before Combat');
      return;
    case 'declare-attackers': {
      const attackable = myCreatures(s, s.active).filter((c) => canAttack(s, c));
      if (attackable.length === 0) {
        log(s, `${sName(s, s.active)} declares no attacks.`, 'combat', s.active);
        s.combat = undefined;
        s.phase = 'dawn';
        s.step = undefined;
        return;
      }
      s.pending = { kind: 'attackers', player: s.active, prompt: 'Declare attackers' };
      return;
    }
    case 'attackers-response':
      openWindow(s, 'After attackers declared');
      return;
    case 'declare-blockers': {
      const defender = other(s.active);
      const hasBlockers = myCreatures(s, defender).some((b) =>
        (s.combat?.attackers ?? []).some((a) => {
          const att = getPerm(s, a.uid); // may have died to a response
          return !!att && canBlock(s, b, att);
        }),
      );
      if (hasBlockers) {
        s.pending = { kind: 'blockers', player: defender, prompt: 'Declare blockers' };
      } else {
        log(s, `${sName(s, defender)} declares no blocks.`, 'combat', defender);
        s.step = 'blockers-response';
      }
      return;
    }
    case 'blockers-response':
      openWindow(s, 'After blockers declared');
      return;
    case 'pre-normal-damage':
      openWindow(s, 'Before combat damage');
      return;
    case 'normal-damage': {
      resolveDamageStep(s, 'first-strike');
      runSBA(s);
      if (s.winner !== null) return;
      resolveDamageStep(s, 'normal');
      runSBA(s);
      if (s.winner !== null) return;
      s.step = 'post-combat';
      return;
    }
    case 'post-combat':
      openWindow(s, 'After combat damage');
      return;
    default:
      throw new Error(`Unknown combat step ${s.step}`);
  }
}

// ------------------------------------------------------------
// Scheduled effects (Delay / Debt) — resolve queued effects at the
// active player's Creation / Dawn boundaries. Entries scheduled by
// either player fire at the matching boundary of the right player.
// ------------------------------------------------------------

export function runScheduled(s: GameState, boundary: 'creation' | 'dawn'): void {
  if (s.scheduled.length === 0) return;
  const active = s.active;
  const inactive = other(active);
  const due = s.scheduled.filter((it) => {
    if (boundary === 'creation') {
      return (it.at === 'nextCreation' && it.byPlayer === active) ||
        (it.at === 'oppNextCreation' && it.byPlayer === inactive);
    }
    return (it.at === 'nextDawn' && it.byPlayer === active) ||
      (it.at === 'oppNextDawn' && it.byPlayer === inactive);
  });
  if (due.length === 0) return;
  s.scheduled = s.scheduled.filter((it) => !due.includes(it));
  for (const it of due) {
    log(s, `Scheduled (${it.name}) resolves for ${sName(s, it.byPlayer)}.`, 'effect', it.byPlayer);
    const item: StackItem = {
      uid: newUid(s),
      kind: 'trigger',
      name: it.name,
      controller: it.byPlayer,
      targetUids: [],
      effects: it.effects,
    };
    runEffects(s, item, it.byPlayer);
    if (s.winner !== null) return;
  }
  runSBA(s);
}

// ------------------------------------------------------------
// Turn beginning (upkeep inside Creation)
// ------------------------------------------------------------

function beginTurn(s: GameState): void {
  s.turn++;
  s.step = undefined;
  // per-turn reset (both players — Echo rules count across either player's turn)
  for (const p of s.players) {
    p.echoGenThisTurn = 0;
    p.echoFallenUsed = false;
    p.echoStrikeUsed = false;
    p.powerUsed = false;
    p.passiveUsed = [];
    p.passed = false;
  }
  s.creatureDestroyedThisTurn = false;
  for (const perm of s.battlefield) {
    perm.exhausted = false;
    perm.sick = false;
    perm.usedThisTurn = [];
    perm.lastDamager = undefined;
    perm.lastDamageCombat = false;
    perm.lastCombatSource = undefined;
  }
  const p = s.players[s.active];
  p.dawns++;
  p.maxEssence = Math.min(CFG.maxEssence, p.dawns + (s.active !== s.config.startingPlayer && p.dawns <= CFG.secondPlayerEssenceTurns ? CFG.secondPlayerEssenceBonus : 0));
  p.essence = p.maxEssence;
  p.tempEssence = 0;
  s.stats.stats[s.active].essenceTotal += p.maxEssence;
  log(s, `— Turn ${s.turn}: ${sName(s, s.active)} (Essence ${p.maxEssence}) —`, 'phase', s.active);

  // scheduled effects resolving at a Creation boundary (Delay / Debt)
  runScheduled(s, 'creation');
  if (s.winner !== null) return;

  // ritual countdown at the start of the turn (state-based actions complete the ritual at 0)
  for (const perm of [...s.battlefield]) {
    if (perm.controller !== s.active) continue;
    const def = getCard(perm.cardId);
    if (def.ritual?.interval === 'creation' && def.ritual.model === 'countdown' && perm.counters > 0) {
      perm.counters--;
      log(s, `${def.name}: countdown ${perm.counters} left.`, 'effect', s.active);
    }
  }
  runSBA(s);
  if (s.winner !== null) return;
  // Sovereign passive (e.g. Steadfast Vigil) + Creation triggers (temples) —
  // resolved immediately, no response window at the turn beginning
  fireSovereignPassive(s, s.active, 'creation');
  fireEvent(s, s.active, 'creation');
  resolveStackNow(s);
  if (s.winner !== null) return;

  // draw: the starting player skips their first turn draw
  if (!(s.turn === 1 && s.active === s.config.startingPlayer)) {
    drawCards(s, s.active, 1);
  }
  if (s.winner !== null) return;
  openWindow(s, `Creation — turn ${s.turn} (${sName(s, s.active)})`);
}

// ------------------------------------------------------------
// Dawn — the turn-ending phase
// ------------------------------------------------------------

function dawnAuto(s: GameState): void {
  if (s.step === undefined) {
    // response window at the end of the turn: both players may cast Miracles
    s.step = 'dawn-window';
    openWindow(s, 'Dawn — end of turn');
    return;
  }
  if (s.step === 'dawn-end') {
    // dawn rituals + dawn triggers
    for (const perm of [...s.battlefield]) {
      if (perm.controller !== s.active) continue;
      const def = getCard(perm.cardId);
      if (def.ritual?.interval === 'dawn' && def.ritual.model === 'countdown' && perm.counters > 0) {
        perm.counters--;
        log(s, `${def.name}: countdown ${perm.counters} left.`, 'effect', s.active);
      }
    }
    runSBA(s);
    if (s.winner !== null) return;
    // scheduled effects resolving at a Dawn boundary (Delay / Debt)
    runScheduled(s, 'dawn');
    if (s.winner !== null) return;
    fireEvent(s, s.active, 'dawn');
    resolveStackNow(s);
    if (s.winner !== null) return;
    // remove until-Dawn effects, clear marked damage, drop temporary Essence
    for (const perm of s.battlefield) {
      perm.buffs = perm.buffs.filter((b) => b.dur !== 'dawn');
      perm.markedDamage = 0;
      perm.deathTouched = false;
    }
    for (const p of s.players) {
      if (p.tempEssence > 0) {
        log(s, `${sName(s, p.id)}: ${p.tempEssence} temporary Essence fades.`, 'effect', p.id);
        p.essence -= p.tempEssence;
        p.tempEssence = 0;
      }
    }
    s.step = 'dawn-hand';
    const ap = s.players[s.active];
    if (ap.hand.length > CFG.handLimit) {
      s.pending = {
        kind: 'discard-dawn',
        player: s.active,
        cardUids: ap.hand.map((c) => c.uid),
        prompt: `Discard ${ap.hand.length - CFG.handLimit} card(s) — hand limit ${CFG.handLimit}`,
      };
      return;
    }
  }
  if (s.step === 'dawn-hand') {
    nextTurn(s);
  }
}

function nextTurn(s: GameState): void {
  if (s.turn >= MAX_TURNS) {
    // safety cap for simulations: extremely long games are scored as draws
    s.players[0].lost = true;
    s.players[1].lost = true;
    log(s, `Turn cap (${MAX_TURNS}) reached — the game is scored as a draw.`, 'error');
    checkDefeat(s);
    return;
  }
  s.active = other(s.active);
  s.step = 'turn-start';
  s.phase = 'creation';
}

// ------------------------------------------------------------
// Playing cards & abilities
// ------------------------------------------------------------

function doPlayCard(
  s: GameState,
  action: Extract<GameAction, { t: 'playCard' }>,
): void {
  if (s.pending?.kind !== 'priority') throw new Error('No priority window open');
  const actor = s.pending.player;
  const p = s.players[actor];
  const cardInst = p.hand.find((c) => c.uid === action.cardUid);
  if (!cardInst) throw new Error('Card not in hand');
  const def = getCard(cardInst.cardId);

  // timing: Miracles and Interventions are response-speed spells — castable by
  // either player in every priority window (Creation, the Combat steps, Dawn).
  // Everything else is cast only by the active player during their Creation.
  const isResponse = def.type === 'miracle' || def.type === 'intervention';
  if (!isResponse) {
    if (actor !== s.active) throw new Error('This card can only be played during your own Creation');
    if (s.phase !== 'creation') throw new Error('This card can only be played during Creation');
  }
  if (def.type === 'temple' && myTemples(s, actor).length >= CFG.maxTemples) {
    throw new Error(`Temple limit (${CFG.maxTemples}) reached`);
  }

  // targets
  const needTarget = castTargetRequirement(def);
  const counterRestr = counterTargetNeeded(def);
  let wardCost = 0;
  if (counterRestr) {
    const target = s.stack.find((st) => st.uid === action.targetUids[0]);
    if (!target || target.kind !== 'spell') throw new Error('Counter target must be a spell on the stack');
    const t = target.isSpellType!;
    if (counterRestr === 'miracle' && t !== 'miracle' && t !== 'intervention') {
      throw new Error('This counter only targets Miracles and Interventions');
    }
  } else if (needTarget) {
    if (needTarget.kind === 'chosen-creature-or-sovereign') {
      const given = action.targetUids.length + (action.targetPlayer !== undefined ? 1 : 0);
      if (given !== 1) throw new Error('Exactly one target required');
    } else if (action.targetUids.length !== 1) {
      throw new Error('Exactly one target required');
    }
    if (action.targetUids.length === 1) {
      const perm = getPerm(s, action.targetUids[0]);
      if (!perm) throw new Error('Target not on the battlefield');
      validateTargetSpec(s, actor, needTarget, perm);
      wardCost = wardCostFor(s, perm, actor);
    }
  } else if (action.targetUids.length > 0) {
    throw new Error('This card takes no targets');
  }

  // affordability (Essence + Echo + Ward)
  if (p.essence < def.essence + wardCost) throw new Error('Not enough Essence');
  if (def.echo && p.echoes < def.echo) throw new Error('Not enough Echoes');
  if (wardCost > 0) {
    spendEssence(s, actor, wardCost);
    log(s, `Ward: ${sName(s, actor)} pays ${wardCost} extra Essence.`, 'effect', actor);
  }
  spendEssence(s, actor, def.essence);
  if (def.echo) spendEcho(s, actor, def.echo);

  // hand → stack
  p.hand = p.hand.filter((c) => c.uid !== action.cardUid);
  const item: StackItem = {
    uid: newUid(s),
    kind: 'spell',
    name: def.name,
    controller: actor,
    cardId: def.id,
    castCard: cardInst,
    targetUids: action.targetUids,
    targetPlayer: action.targetPlayer,
    effects: def.effects ?? [],
    isSpellType: def.type,
  };
  s.stack.push(item);
  s.stats.stats[actor].spellsCast++;
  if (def.type === 'intervention') s.stats.stats[actor].interventionsCast++;
  log(
    s,
    `${sName(s, actor)} casts ${def.name}${def.type === 'creature' ? ` (${def.atk}/${def.hp})` : ''}.`,
    'action',
    actor,
  );
  // spellcasting rewards: Sovereign passive (e.g. Astral Attunement) + card triggers
  if (def.type === 'miracle') {
    fireSovereignPassive(s, actor, 'miracleCast', { cardId: def.id });
    fireEvent(s, actor, 'miracleCast');
  }
  // Judgment: the opposing player's permanents may punish spellcasting
  if (isResponse) fireEvent(s, other(actor), 'oppCastSpell');
  // priority passes to the other player
  s.players[0].passed = false;
  s.players[1].passed = false;
  s.pending = { kind: 'priority', player: other(actor), prompt: 'Respond' };
  s.priority = other(actor);
}

function validateTargetSpec(
  s: GameState,
  actor: PlayerId,
  spec: TargetSpec,
  perm: Perm,
  sourceUid?: number,
): void {
  const def = getCard(perm.cardId);
  if (spec.notSelf && sourceUid !== undefined && perm.uid === sourceUid) {
    throw new Error('Target must be another creature than the source');
  }
  switch (spec.kind) {
    case 'chosen-creature':
    case 'chosen':
      if (perm.type !== 'creature') throw new Error('Target must be a creature');
      break;
    case 'chosen-creature-own':
      if (perm.type !== 'creature') throw new Error('Target must be a creature');
      if (perm.controller !== actor) throw new Error('Target must be your own creature');
      break;
    case 'chosen-creature-opp':
      if (perm.type !== 'creature') throw new Error('Target must be a creature');
      if (perm.controller === actor) throw new Error('Target must be an opposing creature');
      break;
    case 'chosen-permanent':
      if (perm.type === 'creature') throw new Error('Target must be a Temple, Relic or Ritual');
      break;
    case 'chosen-permanent-opp':
      if (perm.type === 'creature') throw new Error('Target must be a Temple, Relic or Ritual');
      if (perm.controller === actor) throw new Error('Target must belong to an opponent');
      break;
    case 'attacking-or-blocking': {
      const inCombat =
        (s.combat?.attackers.some((a) => a.uid === perm.uid) ?? false) ||
        (s.combat?.blocks[perm.uid] !== undefined) ||
        // Guard creatures under direct attack count as being in combat
        (s.combat?.attackers.some((a) => a.target === perm.uid) ?? false);
      if (!inCombat) throw new Error('Target must be attacking or blocking');
      break;
    }
    case 'chosen-attacker': {
      const isAttacking = s.combat?.attackers.some((a) => a.uid === perm.uid) ?? false;
      if (!isAttacking) throw new Error('Target must be an attacking creature');
      break;
    }
  }
  if (spec.maxEssenceCost !== undefined && def.essence > spec.maxEssenceCost) {
    throw new Error(`Target must cost ${spec.maxEssenceCost} or less Essence`);
  }
  if (spec.minEssenceCost !== undefined && def.essence < spec.minEssenceCost) {
    throw new Error(`Target must cost ${spec.minEssenceCost} or more Essence`);
  }
  if (spec.damaged && perm.markedDamage <= 0) {
    throw new Error('Target must already have damage marked');
  }
}

function doActivate(
  s: GameState,
  action: Extract<GameAction, { t: 'activate' }>,
): void {
  if (s.pending?.kind !== 'priority') throw new Error('No priority window open');
  const actor = s.pending.player;
  const perm = getPerm(s, action.sourceUid);
  if (!perm) throw new Error('Ability source not on the battlefield');
  if (perm.controller !== actor) throw new Error('Not your permanent');
  const def = getCard(perm.cardId);
  const spec = def.activated?.[action.index];
  if (!spec) throw new Error('Unknown ability');

  // timing
  if (spec.timing === 'creation') {
    if (actor !== s.active || s.phase !== 'creation') {
      throw new Error('This ability can only be used during your own Creation');
    }
  }
  if (spec.oncePerTurn && perm.usedThisTurn.includes(spec.name)) {
    throw new Error('Already used this turn');
  }
  if (spec.exhaust && (perm.exhausted || perm.sick)) {
    throw new Error('The source must be ready (not exhausted, not entered this turn)');
  }
  const p = s.players[actor];
  const essenceCost = spec.essence ?? 0;
  const echoCost = spec.echo ?? 0;
  const healthCost = spec.costHealth ?? 0;
  let wardCost = 0;
  if (spec.target) {
    if (action.targetUids.length !== 1) throw new Error('Exactly one target required');
    const target = getPerm(s, action.targetUids[0]);
    if (!target) throw new Error('Target not on the battlefield');
    validateTargetSpec(s, actor, spec.target, target, perm.uid);
    wardCost = wardCostFor(s, target, actor);
  } else if (action.targetUids.length > 0) {
    throw new Error('This ability takes no targets');
  }
  if (p.essence < essenceCost + wardCost) throw new Error('Not enough Essence');
  if (p.echoes < echoCost) throw new Error('Not enough Echoes');
  if (healthCost > 0 && p.health <= healthCost) {
    throw new Error(`Paying ${healthCost} Health now would be lethal`);
  }
  if (wardCost > 0) {
    spendEssence(s, actor, wardCost);
    log(s, `Ward: ${sName(s, actor)} pays ${wardCost} extra Essence.`, 'effect', actor);
  }
  if (essenceCost > 0) spendEssence(s, actor, essenceCost);
  if (echoCost > 0) spendEcho(s, actor, echoCost);
  if (healthCost > 0) {
    p.health -= healthCost;
    log(s, `${sName(s, actor)} pays ${healthCost} Health (${p.health}/${CFG.startingHealth} left).`, 'life', actor);
    checkDefeat(s);
    if (s.winner !== null) return;
  }
  if (spec.exhaust) perm.exhausted = true;
  if (spec.oncePerTurn) perm.usedThisTurn.push(spec.name);
  if (spec.sacrifice) {
    // sacrifice is part of the cost
    s.battlefield = s.battlefield.filter((x) => x.uid !== perm.uid);
    s.players[perm.owner].discard.push({ uid: perm.uid, cardId: perm.cardId, owner: perm.owner });
    log(s, `${def.name} is sacrificed.`, 'action', actor);
  }

  const item: StackItem = {
    uid: newUid(s),
    kind: 'ability',
    name: `${def.name} — ${spec.name}`,
    controller: actor,
    cardId: def.id,
    sourceUid: spec.sacrifice ? undefined : perm.uid,
    targetUids: action.targetUids,
    effects: spec.effects,
  };
  s.stack.push(item);
  log(s, `${sName(s, actor)} activates ${def.name}: ${spec.name}.`, 'action', actor);
  s.players[0].passed = false;
  s.players[1].passed = false;
  s.pending = { kind: 'priority', player: other(actor), prompt: 'Respond' };
  s.priority = other(actor);
}

function doPower(s: GameState): void {
  if (s.pending?.kind !== 'priority') throw new Error('No priority window open');
  const actor = s.pending.player;
  if (actor !== s.active) throw new Error('Ascendant Power: only during your own turn');
  if (s.phase !== 'creation') throw new Error('Ascendant Power: only during Creation');
  const p = s.players[actor];
  if (p.powerUsed) throw new Error('Ascendant Power already used this turn');
  if (p.echoes < CFG.powerEchoCost) throw new Error(`Not enough Echoes (${CFG.powerEchoCost} needed)`);
  spendEcho(s, actor, CFG.powerEchoCost);
  p.powerUsed = true;
  const sov = SOVEREIGN_MAP[p.sovereignId];
  const item: StackItem = {
    uid: newUid(s),
    kind: 'power',
    name: `${sov.name} — ${sov.power.name}`,
    controller: actor,
    targetUids: [],
    effects: [],
  };
  s.stack.push(item);
  log(s, `${sName(s, actor)} activates ${sov.power.name} (${CFG.powerEchoCost} Echoes).`, 'action', actor);
  s.players[0].passed = false;
  s.players[1].passed = false;
  s.pending = { kind: 'priority', player: other(actor), prompt: 'Respond' };
  s.priority = other(actor);
}

// ------------------------------------------------------------
// Combat declarations
// ------------------------------------------------------------

function doAttackers(s: GameState, attacks: CombatAssignment[]): void {
  if (s.pending?.kind !== 'attackers') throw new Error('Not an attack declaration window');
  if (s.pending.player !== s.active) throw new Error('Only the active player declares attackers');
  validateAttackers(s, attacks);
  if (attacks.length === 0) {
    log(s, `${sName(s, s.active)} declares no attacks.`, 'combat', s.active);
    s.combat = undefined;
    s.phase = 'dawn';
    s.step = undefined;
    s.pending = null;
    return;
  }
  s.combat = { attackers: attacks, blocks: {}, order: {} };
  for (const atk of attacks) {
    const perm = getPerm(s, atk.uid)!;
    const e = eff(s, perm);
    if (!hasKw(e, 'vigilance')) perm.exhausted = true;
  }
  const names = attacks
    .map((a) => `${getCard(getPerm(s, a.uid)!.cardId).name}${a.target === 'sovereign' ? '' : ` → ${getCard(getPerm(s, a.target)!.cardId).name}`}`)
    .join(', ');
  log(s, `${sName(s, s.active)} attacks with ${names}.`, 'combat', s.active);
  // Judgment: the defender's permanents may punish the aggression
  fireEvent(s, other(s.active), 'oppAttacked');
  // triggers
  for (const atk of attacks) {
    fireEvent(s, s.active, 'attacked', { permUid: atk.uid });
  }
  if (attacks.length >= 2) fireEvent(s, s.active, 'attackDeclared2');
  if (attacks.length >= 3) fireEvent(s, s.active, 'attackDeclared3');
  s.step = 'attackers-response';
  s.pending = null;
}

function doBlockers(
  s: GameState,
  blocks: { blockerUid: number; attackerUid: number }[],
): void {
  if (s.pending?.kind !== 'blockers') throw new Error('Not a block declaration window');
  const defender = other(s.active);
  if (s.pending.player !== defender) throw new Error('Only the defending player declares blockers');
  if (!s.combat) throw new Error('No combat in progress');
  const seen = new Set<number>();
  const map: Record<number, number> = {};
  for (const b of blocks) {
    const blocker = getPerm(s, b.blockerUid);
    const attacker = getPerm(s, b.attackerUid);
    if (!blocker || !attacker) throw new Error('Blocker or attacker not found');
    if (blocker.controller !== defender) throw new Error('Blocker must be controlled by the defender');
    if (seen.has(b.blockerUid)) throw new Error('A creature can block only one attacker');
    const isAttacking = s.combat.attackers.some((a) => a.uid === b.attackerUid);
    if (!isAttacking) throw new Error('That creature is not attacking');
    if (!canBlock(s, blocker, attacker)) {
      throw new Error(`${getCard(blocker.cardId).name} cannot block ${getCard(attacker.cardId).name}`);
    }
    seen.add(b.blockerUid);
    map[b.blockerUid] = b.attackerUid;
  }
  // Challenge: an unblocked attacker with Challenge must be blocked if the
  // defender still controls an unused creature that can legally block it
  {
    const preview = { ...s.combat.blocks, ...map };
    const savedBlocks = s.combat.blocks;
    s.combat.blocks = preview;
    const violation = challengeViolation(s, defender, new Set(Object.keys(map).map(Number)));
    s.combat.blocks = savedBlocks;
    if (violation) {
      throw new Error(`${getCard(violation.cardId).name} has Challenge and must be blocked`);
    }
  }
  s.combat.blocks = map;
  // damage assignment order for multi-blocks (auto: weakest first, logged)
  for (const atk of s.combat.attackers) {
    const blockersOf = Object.entries(map)
      .filter(([, a]) => a === atk.uid)
      .map(([bUid]) => getPerm(s, Number(bUid))!)
      .filter((p) => !!p);
    if (blockersOf.length > 1) {
      const ordered = orderBlockers(s, blockersOf);
      s.combat.order[atk.uid] = ordered.map((p) => p.uid);
      log(
        s,
        `Damage order vs ${getCard(getPerm(s, atk.uid)!.cardId).name}: ${ordered.map((p) => getCard(p.cardId).name).join(' → ')}.`,
        'combat',
        defender,
      );
    }
  }
  if (blocks.length > 0) {
    const desc = blocks
      .map((b) => `${getCard(getPerm(s, b.blockerUid)!.cardId).name} blocks ${getCard(getPerm(s, b.attackerUid)!.cardId).name}`)
      .join(', ');
    log(s, `${sName(s, defender)} blocks: ${desc}.`, 'combat', defender);
    // 'blocked' triggers of each blocker (defensive mechanics)
    for (const b of blocks) {
      fireEvent(s, defender, 'blocked', { permUid: b.blockerUid });
    }
  } else {
    log(s, `${sName(s, defender)} declares no blocks.`, 'combat', defender);
  }
  s.step = 'blockers-response';
  s.pending = null;
}

function doDiscardDawn(s: GameState, cardUids: number[]): void {
  if (s.pending?.kind !== 'discard-dawn') throw new Error('Not a discard window');
  const actor = s.pending.player;
  const p = s.players[actor];
  const excess = p.hand.length - CFG.handLimit;
  if (cardUids.length !== excess) throw new Error(`Discard exactly ${excess} card(s)`);
  for (const uid of cardUids) {
    const idx = p.hand.findIndex((c) => c.uid === uid);
    if (idx < 0) throw new Error('Card not in hand');
    const c = p.hand.splice(idx, 1)[0];
    p.discard.push(c);
    log(s, `${sName(s, actor)} discards ${getCard(c.cardId).name} (hand limit).`, 'action', actor);
  }
  s.pending = null;
}

export { guardCreatures };
