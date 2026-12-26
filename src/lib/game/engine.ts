import type {
  BattleAssignment,
  CardDef,
  GameAction,
  GameConfig,
  GameState,
  Perm,
  PlayerId,
  StackItem,
  TargetSpec,
} from './types';
import { CFG } from './constants';
import { getCard, validateRegistryOnce, isChampionCandidate } from './registry';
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
  sName,
  fireEvent,
  checkDefeat,
  drawCards,
  emptyPlayerState,
  effectiveMaxEssence,
  championOf,
  rand,
} from './core';
import { runEffects, summonPerm, wardCostFor } from './effects';
import { runSBA } from './sba';
import {
  canAttack,
  canBlock,
  guardCreatures,
  validateAttackers,
  resolveDamageStep,
  orderBlockers,
} from './battle';

// ============================================================
// Echoes of Eternity — rules engine (The Five Realms core set)
// Turn structure: Dawn → Battle → Dusk.
// Dawn: turn beginning (Essence refresh, rites, draw) then the active
//   player casts any card; both players may cast Interventions.
// Battle: attackers/blockers are declared; both players may cast
//   Interventions during every window.
// Dusk: the turn-ending response window — ANY card playable during
//   Dawn may also be played here by the active player (Creatures,
//   Temples, Rites enter play normally; creatures played during Dusk
//   cannot attack until a later legal attack opportunity).
// Opening: both players may mulligan at an escalating Health cost.
// Deterministic: same (initial state, actions, seed) → same game.
// ============================================================

const CHOSEN_FAMILY = new Set<string>([
  'chosen-creature',
  'chosen-creature-opp',
  'chosen-creature-own',
  'chosen-creature-or-champion',
  'attacking-or-blocking',
  'chosen-attacker',
  'chosen-permanent',
  'chosen-permanent-opp',
  'chosen', // plain 'chosen' specs (Smite the Weak, Purge the Profane) never required a target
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

/** Counter spells target Interventions on the stack (the unified spell type). */
export function counterTargetNeeded(def: CardDef): 'any' | null {
  if ((def.effects ?? []).some((e) => e.t === 'counter')) return 'any';
  return null;
}

/** Health cost of a player's next mulligan, or null when they are out of redraws. */
export function mulliganCostFor(p: GameState['players'][number]): number | null {
  if (p.mulligans >= CFG.maxMulligans) return null;
  return CFG.mulliganCosts[p.mulligans];
}

// ------------------------------------------------------------
// Game creation
// ------------------------------------------------------------

function emptyStats() {
  return {
    essenceSpent: 0,
    essenceTotal: 0,
    championAbilities: 0,
    cardsDrawn: 0,
    creaturesLost: 0,
    creaturesKilled: 0,
    spellsCast: 0,
    interventionsCast: 0,
    damageDealtToChampion: 0,
  };
}

export const MAX_TURNS = 60;

export function createGame(cfg: GameConfig): GameState {
  validateRegistryOnce();
  // Champions are creature cards selected separately from the
  // 39-card main decks; they command from the Champion (command) zone.
  for (const champ of [cfg.championA, cfg.championB]) {
    if (!isChampionCandidate(champ)) {
      throw new Error(`Champion must be a creature card (got '${champ}')`);
    }
  }
  let uid = 1;
  const deckA = cfg.deckA.map((cardId) => ({ uid: uid++, cardId, owner: 0 as PlayerId }));
  const deckB = cfg.deckB.map((cardId) => ({ uid: uid++, cardId, owner: 1 as PlayerId }));
  shuffleInPlace(deckA, seedRand(cfg.seed * 2));
  shuffleInPlace(deckB, seedRand(cfg.seed * 2 + 1));

  function seedRand(seed: number): () => number {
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

  const championUidA = 100; // stable, reserved — never collides with battlefield uids (>= 1000)
  const championUidB = 200;
  const s: GameState = {
    players: [
      emptyPlayerState(0, cfg.championA, championUidA, deckA),
      emptyPlayerState(1, cfg.championB, championUidB, deckB),
    ],
    turn: 0,
    active: startingPlayer,
    phase: 'dawn',
    step: 'turn-start',
    stack: [],
    battlefield: [],
    log: [],
    rngSeed: (cfg.seed >>> 0) || 1,
    uidCounter: 1000,
    pending: null,
    discardQueue: [],
    priority: null,
    winner: null,
    creatureDestroyedThisTurn: false,
    stats: {
      winner: null,
      startingPlayer,
      turns: 0,
      finalHealth: [CFG.startingHealth, CFG.startingHealth],
      mulligans: [0, 0],
      stats: [emptyStats(), emptyStats()],
      keyEvents: [],
    },
    config: {
      startingPlayer,
      humanPlayer: cfg.humanPlayer,
      vsAi: cfg.vsAi,
      silent: cfg.silent,
      noMulligan: cfg.noMulligan,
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
  // opening mulligan phase (skippable for fast simulations)
  if (s.config.noMulligan) {
    s.players[0].mulliganKept = true;
    s.players[1].mulliganKept = true;
  } else {
    s.phase = 'mulligan';
  }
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
      case 'attackers':
        doAttackers(s, action.attacks);
        break;
      case 'blockers':
        doBlockers(s, action.blocks);
        break;
      case 'discard-dusk':
        doDiscardDusk(s, action.cardUids);
        break;
      case 'discard-choice':
        doDiscardChoice(s, action.cardUids);
        break;
      case 'mulligan':
        doMulligan(s, action);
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
    // a "discard a card (your choice)" created by the resolving item is
    // answered BEFORE any new response window opens
    if (openQueuedDiscard(s)) return;
    openWindow(s, 'Response window');
  } else {
    stepForward(s);
  }
}

/** Pop the next queued chosen-discard and open its pick window.
 * Returns false when nothing is queued (or every entry is stale). */
function openQueuedDiscard(s: GameState): boolean {
  while (s.discardQueue.length > 0 && s.winner === null) {
    const next = s.discardQueue.shift()!;
    const p = s.players[next.player];
    if (p.hand.length === 0) continue; // hand emptied by a later effect
    const n = Math.min(next.n, p.hand.length);
    s.pending = {
      kind: 'discard',
      player: next.player,
      n,
      cardUids: p.hand.map((c) => c.uid),
      prompt: `${next.source}: discard ${n} card${n > 1 ? 's' : ''} — your choice`,
    };
    s.priority = next.player;
    return true;
  }
  return false;
}

function stepForward(s: GameState): void {
  switch (s.phase) {
    case 'dawn':
      s.phase = 'battle';
      s.step = 'before-battle';
      break;
    case 'battle':
      switch (s.step) {
        case 'before-battle':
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
        case 'post-battle':
          s.battle = undefined;
          s.phase = 'dusk';
          s.step = undefined;
          break;
        default:
          throw new Error(`Unexpected battle step ${s.step}`);
      }
      break;
    case 'dusk':
      // the Dusk response window closed (both players passed): run end-of-turn upkeep
      if (s.step === 'dusk-window') s.step = 'dusk-end';
      break;
    default:
      break;
  }
}

function resolveTop(s: GameState): void {
  const item = s.stack.pop()!;
  resolveItem(s, item);
}

/** Resolve the whole stack without player interaction (Dawn / Dusk triggers). */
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
      if (def.type === 'creature' || def.type === 'temple' || def.type === 'rite') {
        summonPerm(s, item);
      } else {
        runEffects(s, item, item.controller);
        if (item.castCard) s.players[item.controller].graveyard.push(item.castCard);
      }
      break;
    }
    case 'ability':
    case 'trigger':
      runEffects(s, item, item.controller);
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
    // queued chosen-discards are always answered before anything else
    if (s.discardQueue.length > 0 && openQueuedDiscard(s)) continue;
    switch (s.phase) {
      case 'mulligan':
        mulliganAuto(s);
        break;
      case 'dawn':
        if (s.step === 'turn-start') {
          // automatic turn beginning: Essence, un-exhaust, Dawn triggers, draw
          beginTurn(s);
        } else {
          openWindow(s, `Dawn — turn ${s.turn} (${sName(s, s.active)})`);
        }
        break;
      case 'battle':
        battleAuto(s);
        break;
      case 'dusk':
        duskAuto(s);
        break;
      default:
        return;
    }
  }
}

// ------------------------------------------------------------
// The opening mulligan
// ------------------------------------------------------------

function mulliganAuto(s: GameState): void {
  // both players decided: the game begins
  if (s.players[0].mulliganKept && s.players[1].mulliganKept) {
    s.phase = 'dawn';
    s.step = 'turn-start';
    s.active = s.config.startingPlayer;
    return;
  }
  // the starting player decides first, then the second player
  const decider: PlayerId = !s.players[s.config.startingPlayer].mulliganKept
    ? s.config.startingPlayer
    : other(s.config.startingPlayer);
  const p = s.players[decider];
  const cost = mulliganCostFor(p);
  s.pending = {
    kind: 'mulligan',
    player: decider,
    prompt: cost === null
      ? `Mulligan — ${sName(s, decider)}: no redraws left`
      : `Mulligan — ${sName(s, decider)}: redraw for ${cost} Health?`,
    mulliganCost: cost === null ? undefined : cost,
  };
  s.priority = decider;
}

function doMulligan(s: GameState, action: Extract<GameAction, { t: 'mulligan' }>): void {
  if (s.pending?.kind !== 'mulligan') throw new Error('Not a mulligan window');
  if (s.pending.player !== action.player) throw new Error('Not your mulligan window');
  const p = s.players[action.player];
  if (!action.take) {
    p.mulliganKept = true;
    log(s, `${sName(s, action.player)} keeps their hand.`, 'phase', action.player);
    s.pending = null;
    return;
  }
  const cost = mulliganCostFor(p);
  if (cost === null) throw new Error('No mulligans left');
  if (p.health - cost < 1) throw new Error('Not enough Health to mulligan again');
  // pay the cost, shuffle the hand back, draw a fresh hand of the same size
  p.health -= cost;
  p.mulligans++;
  s.stats.mulligans[action.player]++;
  const handSize = p.hand.length;
  const shuffled = [...p.hand, ...p.deck];
  shuffleInPlace(shuffled, () => rand(s));
  p.deck = shuffled.slice(handSize);
  p.hand = shuffled.slice(0, handSize);
  log(
    s,
    `${sName(s, action.player)} redraws their starting hand (${cost} Health: ${p.health}/${CFG.startingHealth}).`,
    'phase',
    action.player,
  );
  if (p.mulligans >= CFG.maxMulligans) {
    p.mulliganKept = true;
    s.pending = null;
  } else {
    // stay on the same player: clear the stale window so the advance loop
    // re-opens it with the new (higher) cost
    s.pending = null;
  }
}

// ------------------------------------------------------------
// Turn beginning (upkeep inside Dawn)
// ------------------------------------------------------------

function beginTurn(s: GameState): void {
  s.turn++;
  s.step = undefined;
  // per-turn reset (both players)
  for (const p of s.players) {
    p.passed = false;
    p.champion.exhausted = false; // Champion-zone exhaustion clears like battlefield exhaustion
    p.champion.usedThisTurn = [];
  }
  s.creatureDestroyedThisTurn = false;
  for (const perm of s.battlefield) {
    perm.exhausted = false;
    // Temporal Snare: a stunned creature does not ready during its
    // controller's Dawn — it recovers at their next one instead
    if (perm.controller === s.active && perm.stunNextDawn) {
      perm.stunNextDawn = false;
      perm.exhausted = true;
      log(s, `${getCard(perm.cardId).name} does not ready this Dawn.`, 'effect', perm.controller);
    }
    perm.sick = false;
    perm.usedThisTurn = [];
    perm.lastDamager = undefined;
    perm.lastDamageCombat = false;
    perm.lastCombatSource = undefined;
  }
  const p = s.players[s.active];
  p.dawns++;
  // Essence economy: maximum Essence progresses by the player's OWN
  // turn number (independent for both players) plus any permanent ramp,
  // and refreshes fully at the beginning of each of their turns.
  // Unspent Essence never carries over.
  p.maxEssence = effectiveMaxEssence(p);
  p.essence = p.maxEssence;
  p.tempEssence = 0;
  s.stats.stats[s.active].essenceTotal += p.maxEssence;
  log(s, `— Turn ${s.turn}: ${sName(s, s.active)} (Essence ${p.maxEssence}) —`, 'phase', s.active);

  // Dawn-interval rites tick at the start of the turn (state-based
  // actions complete the rite at 0)
  for (const perm of [...s.battlefield]) {
    if (perm.controller !== s.active) continue;
    const def = getCard(perm.cardId);
    if (def.rite?.interval === 'dawn' && def.rite.model === 'countdown' && perm.counters > 0) {
      perm.counters--;
      log(s, `${def.name}: countdown ${perm.counters} left.`, 'effect', s.active);
    }
  }
  runSBA(s);
  if (s.winner !== null) return;
  // Dawn triggers (temples, and Champion-zone triggers explicitly
  // designed to fire from the command zone) — resolved immediately,
  // no response window at the turn beginning
  fireEvent(s, s.active, 'dawn');
  resolveStackNow(s);
  if (s.winner !== null) return;

  // draw: the starting player skips their first turn draw
  if (!(s.turn === 1 && s.active === s.config.startingPlayer)) {
    drawCards(s, s.active, 1);
  }
  if (s.winner !== null) return;
  // dawn-triggered chosen-discards are answered before the Dawn window opens
  if (openQueuedDiscard(s)) return;
  openWindow(s, `Dawn — turn ${s.turn} (${sName(s, s.active)})`);
}

// ------------------------------------------------------------
// Battle — the combat phase
// ------------------------------------------------------------

function battleAuto(s: GameState): void {
  switch (s.step) {
    case 'before-battle':
      openWindow(s, 'Before Battle');
      return;
    case 'declare-attackers': {
      const attackable = myCreatures(s, s.active).filter((c) => canAttack(s, c));
      if (attackable.length === 0) {
        log(s, `${sName(s, s.active)} declares no attacks.`, 'battle', s.active);
        s.battle = undefined;
        s.phase = 'dusk';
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
        (s.battle?.attackers ?? []).some((a) => {
          const att = getPerm(s, a.uid); // may have died to a response
          return !!att && canBlock(s, b, att);
        }),
      );
      if (hasBlockers) {
        s.pending = { kind: 'blockers', player: defender, prompt: 'Declare blockers' };
      } else {
        log(s, `${sName(s, defender)} declares no blocks.`, 'battle', defender);
        s.step = 'blockers-response';
      }
      return;
    }
    case 'blockers-response':
      openWindow(s, 'After blockers declared');
      return;
    case 'pre-normal-damage':
      openWindow(s, 'Before battle damage');
      return;
    case 'normal-damage': {
      const fsDamaged = resolveDamageStep(s, 'first-strike');
      runSBA(s);
      if (s.winner !== null) return;
      const normalDamaged = resolveDamageStep(s, 'normal');
      runSBA(s);
      if (s.winner !== null) return;
      // 'survivedCombat' triggers: creatures that took battle damage and lived
      const survivors = [...new Set([...fsDamaged, ...normalDamaged])]
        .map((uid) => getPerm(s, uid))
        .filter((perm): perm is Perm => !!perm && perm.type === 'creature');
      for (const perm of survivors) {
        fireEvent(s, perm.controller, 'survivedCombat', { permUid: perm.uid });
      }
      resolveStackNow(s);
      if (s.winner !== null) return;
      s.step = 'post-battle';
      return;
    }
    case 'post-battle':
      openWindow(s, 'After battle damage');
      return;
    default:
      throw new Error(`Unknown battle step ${s.step}`);
  }
}

// ------------------------------------------------------------
// Dusk — the turn-ending phase
// ------------------------------------------------------------

function duskAuto(s: GameState): void {
  if (s.step === undefined) {
    // response window at the end of the turn: both players may cast
    // Interventions — and the active player may play ANY card that is
    // playable during Dawn (Creatures, Temples, Rites)
    s.step = 'dusk-window';
    openWindow(s, `Dusk — end of turn ${s.turn}`);
    return;
  }
  if (s.step === 'dusk-end') {
    // Dusk-interval rites tick at the end of the turn
    for (const perm of [...s.battlefield]) {
      if (perm.controller !== s.active) continue;
      const def = getCard(perm.cardId);
      if (def.rite?.interval === 'dusk' && def.rite.model === 'countdown' && perm.counters > 0) {
        perm.counters--;
        log(s, `${def.name}: countdown ${perm.counters} left.`, 'effect', s.active);
      }
    }
    runSBA(s);
    if (s.winner !== null) return;
    fireEvent(s, s.active, 'dusk');
    resolveStackNow(s);
    if (s.winner !== null) return;
    // remove until-Dusk effects, downgrade until-next-Dusk, clear shields
    // and marks, clear marked damage, drop temporary Essence
    for (const perm of s.battlefield) {
      perm.buffs = perm.buffs.flatMap((b) =>
        b.dur === 'dusk' ? [] : b.dur === 'next-dusk' ? [{ ...b, dur: 'dusk' as const }] : [b],
      );
      perm.shielded = false;
      perm.deathMark = undefined;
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
    s.step = 'dusk-hand';
    const ap = s.players[s.active];
    if (ap.hand.length > CFG.handLimit) {
      s.pending = {
        kind: 'discard-dusk',
        player: s.active,
        cardUids: ap.hand.map((c) => c.uid),
        prompt: `Discard ${ap.hand.length - CFG.handLimit} card(s) — hand limit ${CFG.handLimit}`,
      };
      return;
    }
  }
  if (s.step === 'dusk-hand') {
    // queued chosen-discards from the turn-ending triggers are answered
    // before the turn passes
    if (s.discardQueue.length > 0 && openQueuedDiscard(s)) return;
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
  s.phase = 'dawn';
}

// ------------------------------------------------------------
// Playing cards & abilities
// ------------------------------------------------------------

/** True when the active player may play non-Intervention cards right now:
 * during their own Dawn window, or during their Dusk window (any card
 * playable during Dawn is also playable during Dusk). */
function ownMainWindow(s: GameState, actor: PlayerId): boolean {
  if (actor !== s.active) return false;
  if (s.phase === 'dawn') return true;
  if (s.phase === 'dusk') return s.step === 'dusk-window';
  return false;
}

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

  // timing: Interventions are response-speed spells — castable by
  // either player in every priority window (Dawn, the Battle steps, Dusk).
  // Everything else is cast only by the active player during their own
  // Dawn — or, per the core-set timing rule, during their Dusk window.
  const isResponse = def.type === 'intervention';
  if (!isResponse) {
    if (!ownMainWindow(s, actor)) {
      throw new Error('This card can only be played during your own Dawn or Dusk');
    }
  }
  if (def.type === 'temple' && myTemples(s, actor).length >= CFG.maxTemples) {
    throw new Error(`Temple limit (${CFG.maxTemples}) reached`);
  }
  if (def.castCond === 'control3Creatures' && myCreatures(s, actor).length < 3) {
    throw new Error('You must control three or more creatures to cast this');
  }
  if (def.castCond === 'needOwnCreature' && myCreatures(s, actor).length === 0) {
    throw new Error('You must control a creature to cast this');
  }

  // targets
  const needTarget = castTargetRequirement(def);
  const counterRestr = counterTargetNeeded(def);
  let wardCost = 0;
  if (counterRestr) {
    const target = s.stack.find((st) => st.uid === action.targetUids[0]);
    if (!target || target.kind !== 'spell') throw new Error('Counter target must be a spell on the stack');
    const t = target.isSpellType!;
    if (t !== 'intervention') {
      throw new Error('This counter only targets Interventions');
    }
  } else if (needTarget) {
    if (needTarget.kind === 'chosen-creature-or-champion') {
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

  // affordability (Essence + Ward) — Essence is the only resource
  if (p.essence < def.essence + wardCost) throw new Error('Not enough Essence');
  if (wardCost > 0) {
    spendEssence(s, actor, wardCost);
    log(s, `Ward: ${sName(s, actor)} pays ${wardCost} extra Essence.`, 'effect', actor);
  }
  spendEssence(s, actor, def.essence);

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
  // spellcasting rewards: the unified Intervention-cast event
  if (def.type === 'intervention') {
    fireEvent(s, actor, 'interventionCast');
  }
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
): void {
  const def = getCard(perm.cardId);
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
      if (perm.type === 'creature') throw new Error('Target must be a Temple or Rite');
      break;
    case 'chosen-permanent-opp':
      if (perm.type === 'creature') throw new Error('Target must be a Temple or Rite');
      if (perm.controller === actor) throw new Error('Target must belong to an opponent');
      break;
    case 'attacking-or-blocking': {
      const inBattle =
        (s.battle?.attackers.some((a) => a.uid === perm.uid) ?? false) ||
        (s.battle?.blocks[perm.uid] !== undefined) ||
        // Guard creatures under direct attack count as being in battle
        (s.battle?.attackers.some((a) => a.target === perm.uid) ?? false);
      if (!inBattle) throw new Error('Target must be attacking or blocking');
      break;
    }
    case 'chosen-attacker': {
      const isAttacking = s.battle?.attackers.some((a) => a.uid === perm.uid) ?? false;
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

  // The source is either a battlefield permanent or the acting
  // player's Champion in the command zone. Champion abilities are used as
  // though the creature were on the battlefield: normal Essence costs,
  // timing and restrictions, resolved through the stack with priority.
  const champion = championOf(s, actor);
  const isChampionAbility = action.sourceUid === champion.uid;
  let perm: Perm | undefined;
  let champCardId: string | undefined;
  if (isChampionAbility) {
    champCardId = champion.cardId;
  } else {
    perm = getPerm(s, action.sourceUid);
    if (!perm) throw new Error('Ability source not on the battlefield');
    if (perm.controller !== actor) throw new Error('Not your permanent');
    if (isChampionUidOf(s, action.sourceUid)) {
      throw new Error('Champions cannot be used by the opposing player');
    }
  }
  const def = getCard(champCardId ?? perm!.cardId);
  const spec = def.activated?.[action.index];
  if (!spec) throw new Error('Unknown ability');

  // timing: 'dawn' abilities work during the controller's own Dawn AND
  // their Dusk window (any card playable during Dawn is playable during Dusk)
  if (spec.timing === 'dawn') {
    if (!ownMainWindow(s, actor)) {
      throw new Error('This ability can only be used during your own Dawn or Dusk');
    }
  }
  const usedLog = isChampionAbility ? champion.usedThisTurn : perm!.usedThisTurn;
  if (spec.oncePerTurn && usedLog.includes(spec.name)) {
    throw new Error('Already used this turn');
  }
  const sourceExhausted = isChampionAbility ? champion.exhausted : (perm!.exhausted || perm!.sick);
  if (spec.exhaust && sourceExhausted) {
    throw new Error('The source must be ready (not exhausted, not entered this turn)');
  }
  if (isChampionAbility && spec.sacrifice) {
    // Champions cannot be sacrificed — a sacrifice-cost ability is not
    // usable from the Champion zone.
    throw new Error('Champions cannot be sacrificed: this ability is only usable on the battlefield');
  }
  const p = s.players[actor];
  const essenceCost = spec.essence ?? 0;
  let wardCost = 0;
  if (spec.target) {
    // one target required: a battlefield permanent, or a Champion for
    // creature-or-Champion abilities (targetPlayer)
    const isOrChampion = spec.target.kind === 'chosen-creature-or-champion';
    const given = action.targetUids.length + (action.targetPlayer !== undefined ? 1 : 0);
    if (given !== 1) throw new Error('Exactly one target required');
    if (action.targetUids.length === 1) {
      const target = getPerm(s, action.targetUids[0]);
      if (!target) throw new Error('Target not on the battlefield');
      if (isChampionUidOf(s, action.targetUids[0])) {
        // Champions in the command zone cannot be targeted by abilities
        throw new Error('Champions cannot be targeted');
      }
      validateTargetSpec(s, actor, spec.target, target);
      wardCost = wardCostFor(s, target, actor);
    } else if (!isOrChampion) {
      throw new Error('This ability does not target a Champion');
    }
  } else if (action.targetUids.length > 0) {
    throw new Error('This ability takes no targets');
  }
  if (p.essence < essenceCost + wardCost) throw new Error('Not enough Essence');
  if (wardCost > 0) {
    spendEssence(s, actor, wardCost);
    log(s, `Ward: ${sName(s, actor)} pays ${wardCost} extra Essence.`, 'effect', actor);
  }
  if (essenceCost > 0) spendEssence(s, actor, essenceCost);
  if (spec.exhaust) {
    if (isChampionAbility) champion.exhausted = true;
    else perm!.exhausted = true;
  }
  if (spec.oncePerTurn) usedLog.push(spec.name);
  if (spec.sacrifice && perm) {
    // sacrifice is part of the cost (battlefield sources only)
    s.battlefield = s.battlefield.filter((x) => x.uid !== perm!.uid);
    s.players[perm.owner].graveyard.push({ uid: perm.uid, cardId: perm.cardId, owner: perm.owner });
    log(s, `${def.name} is sacrificed.`, 'action', actor);
  }

  const item: StackItem = {
    uid: newUid(s),
    kind: 'ability',
    name: `${def.name} — ${spec.name}`,
    controller: actor,
    cardId: def.id,
    sourceUid: isChampionAbility ? champion.uid : (spec.sacrifice ? undefined : perm!.uid),
    fromChampion: isChampionAbility || undefined,
    targetUids: action.targetUids,
    targetPlayer: action.targetPlayer,
    effects: spec.effects,
  };
  s.stack.push(item);
  if (isChampionAbility) {
    s.stats.stats[actor].championAbilities++;
    log(s, `${sName(s, actor)} commands ${def.name}: ${spec.name} (Champion ability, ${essenceCost} Essence).`, 'action', actor);
  } else {
    log(s, `${sName(s, actor)} activates ${def.name}: ${spec.name}.`, 'action', actor);
  }
  s.players[0].passed = false;
  s.players[1].passed = false;
  s.pending = { kind: 'priority', player: other(actor), prompt: 'Respond' };
  s.priority = other(actor);
}

/** True when a uid is ANY player's Champion (battlefield-immunity checks). */
function isChampionUidOf(s: GameState, uid: number): boolean {
  return s.players.some((p) => p.champion.uid === uid);
}

// ------------------------------------------------------------
// Battle declarations
// ------------------------------------------------------------

function doAttackers(s: GameState, attacks: BattleAssignment[]): void {
  if (s.pending?.kind !== 'attackers') throw new Error('Not an attack declaration window');
  if (s.pending.player !== s.active) throw new Error('Only the active player declares attackers');
  validateAttackers(s, attacks);
  if (attacks.length === 0) {
    log(s, `${sName(s, s.active)} declares no attacks.`, 'battle', s.active);
    s.battle = undefined;
    s.phase = 'dusk';
    s.step = undefined;
    s.pending = null;
    return;
  }
  s.battle = { attackers: attacks, blocks: {}, order: {} };
  for (const atk of attacks) {
    const perm = getPerm(s, atk.uid)!;
    const e = eff(s, perm);
    if (!hasKw(e, 'vigilance')) perm.exhausted = true;
  }
  const names = attacks
    .map((a) => `${getCard(getPerm(s, a.uid)!.cardId).name}${a.target === 'champion' ? '' : ` → ${getCard(getPerm(s, a.target)!.cardId).name}`}`)
    .join(', ');
  log(s, `${sName(s, s.active)} attacks with ${names}.`, 'battle', s.active);
  // triggers
  for (const atk of attacks) {
    fireEvent(s, s.active, 'attacked', { permUid: atk.uid });
  }
  if (attacks.length >= 2) fireEvent(s, s.active, 'attackDeclared2');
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
  if (!s.battle) throw new Error('No battle in progress');
  const seen = new Set<number>();
  const map: Record<number, number> = {};
  for (const b of blocks) {
    const blocker = getPerm(s, b.blockerUid);
    const attacker = getPerm(s, b.attackerUid);
    if (!blocker || !attacker) throw new Error('Blocker or attacker not found');
    if (blocker.controller !== defender) throw new Error('Blocker must be controlled by the defender');
    if (seen.has(b.blockerUid)) throw new Error('A creature can block only one attacker');
    const isAttacking = s.battle.attackers.some((a) => a.uid === b.attackerUid);
    if (!isAttacking) throw new Error('That creature is not attacking');
    if (!canBlock(s, blocker, attacker)) {
      throw new Error(`${getCard(blocker.cardId).name} cannot block ${getCard(attacker.cardId).name}`);
    }
    seen.add(b.blockerUid);
    map[b.blockerUid] = b.attackerUid;
  }
  s.battle.blocks = map;
  // damage assignment order for multi-blocks (auto: weakest first, logged)
  for (const atk of s.battle.attackers) {
    const blockersOf = Object.entries(map)
      .filter(([, a]) => a === atk.uid)
      .map(([bUid]) => getPerm(s, Number(bUid))!)
      .filter((p) => !!p);
    if (blockersOf.length > 1) {
      const ordered = orderBlockers(s, blockersOf);
      s.battle.order[atk.uid] = ordered.map((p) => p.uid);
      log(
        s,
        `Damage order vs ${getCard(getPerm(s, atk.uid)!.cardId).name}: ${ordered.map((p) => getCard(p.cardId).name).join(' → ')}.`,
        'battle',
        defender,
      );
    }
  }
  if (blocks.length > 0) {
    const desc = blocks
      .map((b) => `${getCard(getPerm(s, b.blockerUid)!.cardId).name} blocks ${getCard(getPerm(s, b.attackerUid)!.cardId).name}`)
      .join(', ');
    log(s, `${sName(s, defender)} blocks: ${desc}.`, 'battle', defender);
    // 'blocked' triggers of each blocker (defensive mechanics)
    for (const b of blocks) {
      fireEvent(s, defender, 'blocked', { permUid: b.blockerUid });
    }
  } else {
    log(s, `${sName(s, defender)} declares no blocks.`, 'battle', defender);
  }
  s.step = 'blockers-response';
  s.pending = null;
}

function doDiscardDusk(s: GameState, cardUids: number[]): void {
  if (s.pending?.kind !== 'discard-dusk') throw new Error('Not a discard window');
  const actor = s.pending.player;
  const p = s.players[actor];
  const excess = p.hand.length - CFG.handLimit;
  if (cardUids.length !== excess) throw new Error(`Discard exactly ${excess} card(s)`);
  for (const uid of cardUids) {
    const idx = p.hand.findIndex((c) => c.uid === uid);
    if (idx < 0) throw new Error('Card not in hand');
    const c = p.hand.splice(idx, 1)[0];
    p.graveyard.push(c);
    log(s, `${sName(s, actor)} discards ${getCard(c.cardId).name} (hand limit).`, 'action', actor);
  }
  s.pending = null;
}

/** Answer to a pending 'discard' window: the player's chosen cards
 * ("discard a card" — the choice is theirs) go to the Graveyard. */
function doDiscardChoice(s: GameState, cardUids: number[]): void {
  if (s.pending?.kind !== 'discard') throw new Error('Not a chosen-discard window');
  const actor = s.pending.player;
  const n = s.pending.n ?? 1;
  const p = s.players[actor];
  if (new Set(cardUids).size !== cardUids.length) {
    throw new Error('Each card can be discarded only once');
  }
  if (cardUids.length !== n) throw new Error(`Choose exactly ${n} card(s) to discard`);
  const indices: number[] = [];
  for (const uid of cardUids) {
    const idx = p.hand.findIndex((c) => c.uid === uid);
    if (idx < 0) throw new Error('Card not in hand');
    indices.push(idx);
  }
  for (const idx of indices.sort((a, b) => b - a)) {
    const c = p.hand.splice(idx, 1)[0];
    p.graveyard.push(c);
    log(s, `${sName(s, actor)} discards ${getCard(c.cardId).name}.`, 'action', actor);
  }
  s.pending = null;
}

export { guardCreatures };
