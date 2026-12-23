import type { GameState, PlayerId, PlayerStats, MatchReport } from '../game/types';
import { createGame, applyAction } from '../game/engine';
import { botAction } from '../ai/bot';
import { profileAction, type AiLevel } from '../ai/profiles';
import { mulberry } from '../util/rand';
import { TEST_DECKS, expandDeck, type TestDeck } from '../game/decks';

// ============================================================
// Match simulation — deterministic AI-vs-AI runs with integrity
// detection (stall guard, turn cap, termination reasons).
// Runs silently and mutates state in place for speed.
// ============================================================

export interface MatchResult {
  seed: number;
  deckA: string;
  deckB: string;
  levelA: AiLevel;
  levelB: AiLevel;
  winner: PlayerId | 'draw';
  turns: number;
  startingPlayer: PlayerId;
  finalHealth: [number, number];
  stats: [PlayerStats, PlayerStats];
  termination: 'defeat' | 'deckout' | 'turn-cap' | 'stall';
  /** cards played by each player (for card-level attribution) */
  playedA: string[];
  playedB: string[];
}

function stateHash(s: GameState): string {
  return `${s.turn}|${s.phase}|${s.step}|${s.stack.length}|${s.uidCounter}|${s.log.length}|${s.pending?.kind ?? ''}|${s.pending?.player ?? ''}|${s.battlefield.length}`;
}

export function simulateMatch(
  deckA: TestDeck,
  deckB: TestDeck,
  seed: number,
  levelA: AiLevel = 3,
  levelB: AiLevel = 3,
): MatchResult {
  const state = createGame({
    deckA: expandDeck(deckA),
    deckB: expandDeck(deckB),
    championA: deckA.champion,
    championB: deckB.champion,
    seed,
    humanPlayer: 0,
    vsAi: true,
    silent: true,
  });
  const randA = mulberry(seed * 31 + 7);
  const randB = mulberry(seed * 31 + 13);
  let iter = 0;
  let stall = 0;
  let s: GameState = state;
  let lastHash = stateHash(s);
  const played: [string[], string[]] = [[], []];
  while (s.winner === null && iter++ < 30000) {
    const actor = s.pending?.player ?? 0;
    const action = actor === 0 ? profileAction(s, levelA, randA) : profileAction(s, levelB, randB);
    // capture the played card BEFORE the action removes it from the hand
    const playedCard =
      action.t === 'playCard' ? s.players[actor].hand.find((c) => c.uid === action.cardUid) : undefined;
    s = applyAction(s, action, { inPlace: true });
    const h = stateHash(s);
    const progressed = h !== lastHash || s.winner !== null;
    if (progressed && playedCard) {
      played[actor].push(playedCard.cardId);
    }
    if (!progressed && s.winner === null && iter > 1) {
      // the proposed action was rejected (e.g. an illegal counter target —
      // see bot.ts findCounter). Fall back to a pass so the match continues,
      // exactly like the fuzz harnesses in property.test.ts / ai.test.ts.
      // The stall guard below still trips when even passing makes no
      // observable progress — a genuine engine deadlock.
      s = applyAction(s, { t: 'pass' }, { inPlace: true });
      const h2 = stateHash(s);
      if (h2 === lastHash && s.winner === null) {
        stall++;
        if (stall > 200) {
          s.players[0].lost = true;
          s.players[1].lost = true;
          break;
        }
      } else {
        stall = 0;
      }
      lastHash = h2;
    } else {
      stall = 0;
      lastHash = h;
    }
  }
  let termination: MatchResult['termination'] = 'defeat';
  if (s.winner === null) {
    termination = 'stall';
    s.players[0].lost = true;
    s.players[1].lost = true;
  } else if (s.stats.finalHealth[0] === 0 || s.stats.finalHealth[1] === 0) {
    if (s.log.some((l) => l.kind === 'error' && l.text.includes('empty deck'))) termination = 'deckout';
    else if (s.log.some((l) => l.kind === 'error' && l.text.includes('Turn cap'))) termination = 'turn-cap';
  } else if (s.turn >= 60) {
    termination = 'turn-cap';
  }
  return {
    seed,
    deckA: deckA.id,
    deckB: deckB.id,
    levelA,
    levelB,
    winner: s.winner ?? 'draw',
    turns: s.stats.turns || s.turn,
    startingPlayer: s.stats.startingPlayer,
    finalHealth: s.stats.finalHealth,
    stats: s.stats.stats,
    termination,
    playedA: played[0],
    playedB: played[1],
  };
}

export interface SeriesResult {
  deckA: string;
  deckB: string;
  levelA: AiLevel;
  levelB: AiLevel;
  games: number;
  winsA: number;
  winsB: number;
  draws: number;
  winRateA: number; // of decisive games
  avgTurns: number;
  gamesBeforeTurn5: number;
  gamesTurn10Plus: number;
  avgChampionAbilitiesA: number;
  avgChampionAbilitiesB: number;
  avgEssenceSpentA: number;
  avgEssenceSpentB: number;
  startAdvantageA: number; // games won by the starting player / games
  terminations: Record<MatchResult['termination'], number>;
  matches: MatchResult[];
}

export function simulateSeries(
  deckA: TestDeck,
  deckB: TestDeck,
  games: number,
  baseSeed = 1,
  levelA: AiLevel = 3,
  levelB: AiLevel = 3,
): SeriesResult {
  const matches: MatchResult[] = [];
  let winsA = 0;
  let winsB = 0;
  let draws = 0;
  let turns = 0;
  let before5 = 0;
  let t10 = 0;
  let powA = 0;
  let powB = 0;
  let essA = 0;
  let essB = 0;
  let starterWins = 0;
  const terminations: Record<MatchResult['termination'], number> = {
    defeat: 0,
    deckout: 0,
    'turn-cap': 0,
    stall: 0,
  };
  for (let i = 0; i < games; i++) {
    const r = simulateMatch(deckA, deckB, baseSeed + i * 7919, levelA, levelB);
    matches.push(r);
    terminations[r.termination]++;
    if (r.winner === 0) winsA++;
    else if (r.winner === 1) winsB++;
    else draws++;
    turns += r.turns;
    if (r.turns < 5) before5++;
    if (r.turns >= 10) t10++;
    powA += r.stats[0].championAbilities;
    powB += r.stats[1].championAbilities;
    essA += r.stats[0].essenceSpent;
    essB += r.stats[1].essenceSpent;
    if (r.winner === r.startingPlayer) starterWins++;
  }
  const decisive = winsA + winsB;
  return {
    deckA: deckA.id,
    deckB: deckB.id,
    levelA,
    levelB,
    games,
    winsA,
    winsB,
    draws,
    winRateA: decisive > 0 ? winsA / decisive : 0,
    avgTurns: games > 0 ? turns / games : 0,
    gamesBeforeTurn5: before5,
    gamesTurn10Plus: t10,
    avgChampionAbilitiesA: games > 0 ? powA / games : 0,
    avgChampionAbilitiesB: games > 0 ? powB / games : 0,
    avgEssenceSpentA: games > 0 ? essA / games : 0,
    avgEssenceSpentB: games > 0 ? essB / games : 0,
    startAdvantageA: games > 0 ? starterWins / games : 0,
    terminations,
    matches,
  };
}

/** Round-robin across all test decks at a fixed level. */
export function simulateRoundRobin(
  gamesPerPair: number,
  baseSeed = 1,
  level: AiLevel = 3,
  onProgress?: (done: number, total: number) => void,
): SeriesResult[] {
  const out: SeriesResult[] = [];
  const pairs: [TestDeck, TestDeck][] = [];
  for (let i = 0; i < TEST_DECKS.length; i++) {
    for (let j = i + 1; j < TEST_DECKS.length; j++) {
      pairs.push([TEST_DECKS[i], TEST_DECKS[j]]);
    }
  }
  let done = 0;
  for (const [a, b] of pairs) {
    out.push(simulateSeries(a, b, gamesPerPair, baseSeed + done * 104729, level, level));
    done++;
    onProgress?.(done, pairs.length);
  }
  return out;
}

/** Full deck-vs-deck matrix: every unordered pair of the given decks
 * (mirrors included). */
export function simulateChampionMatrix(
  gamesPerMatchup: number,
  baseSeed = 1,
  level: AiLevel = 3,
  onProgress?: (done: number, total: number) => void,
  decks: TestDeck[] = TEST_DECKS,
): SeriesResult[] {
  const out: SeriesResult[] = [];
  const pairs: [TestDeck, TestDeck][] = [];
  for (let i = 0; i < decks.length; i++) {
    for (let j = i; j < decks.length; j++) {
      pairs.push([decks[i], decks[j]]);
    }
  }
  let done = 0;
  for (const [a, b] of pairs) {
    out.push(simulateSeries(a, b, gamesPerMatchup, base_seed(baseSeed, done), level, level));
    done++;
    onProgress?.(done, pairs.length);
  }
  return out;
}

function base_seed(base: number, i: number): number {
  return base + i * 104729;
}

/** Quick head-to-head ladder used by AI tests: which level wins more? */
export function simulateLadder(
  levelA: AiLevel,
  levelB: AiLevel,
  games: number,
  baseSeed = 1,
): { winsA: number; winsB: number; draws: number } {
  let winsA = 0;
  let winsB = 0;
  let draws = 0;
  for (let g = 0; g < games; g++) {
    const i = g % TEST_DECKS.length;
    const j = (i + 1 + (g % (TEST_DECKS.length - 1))) % TEST_DECKS.length;
    const swap = g % 2 === 1; // alternate seats
    const deckA = TEST_DECKS[swap ? j : i];
    const deckB = TEST_DECKS[swap ? i : j];
    const r = simulateMatch(deckA, deckB, baseSeed + g * 101, swap ? levelB : levelA, swap ? levelA : levelB);
    if (r.winner === 0) {
      if (swap) winsB++;
      else winsA++;
    } else if (r.winner === 1) {
      if (swap) winsA++;
      else winsB++;
    } else draws++;
  }
  return { winsA, winsB, draws };
}

/** Aggregate a MatchReport-like summary from a finished state (UI helper). */
export function reportOf(s: GameState): MatchReport {
  return s.stats;
}

export { botAction };
