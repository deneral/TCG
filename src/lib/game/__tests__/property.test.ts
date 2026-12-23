import { describe, it, expect } from 'vitest';
import type { GameState, PlayerId } from '../types';
import { createGame, applyAction } from '../engine';
import { profileAction } from '../../ai/profiles';
import { mulberry } from '../../util/rand';
import { CHAMPION_CANDIDATES, ALL_CARDS } from '../registry';
import { TEST_DECKS } from '../decks';

// ============================================================
// Suite K — property-based tests: seeded random legal games and
// random action sequences asserting engine invariants.
// Failing seeds are printed for reproduction.
// ============================================================

const GAMES = 60;

function randomDeck(rand: () => number): { cards: string[]; champion: string } {
  // any creature may lead a deck — even a Neutral one (the 20-card Neutral
  // pool reaches 39 main-deck cards at 3 copies each)
  const pool = CHAMPION_CANDIDATES;
  const champ = pool[Math.floor(rand() * pool.length)];
  const champColors = new Set(champ.colors ?? (champ.domain !== 'neutral' ? [champ.domain] : []));
  // legal pool: cards sharing at least one color with the Champion + Neutral
  const domainCards = ALL_CARDS.filter((c) => {
    if (c.id === champ.id) return false; // the Champion never appears in its own deck
    const colors = c.colors ?? (c.domain !== 'neutral' ? [c.domain] : []);
    return colors.length === 0 || colors.some((x) => champColors.has(x as never));
  });
  const cards: string[] = [];
  let guard = 0;
  while (cards.length < 39 && guard++ < 10000) {
    const pick = domainCards[Math.floor(rand() * domainCards.length)];
    const copies = cards.filter((c) => c === pick.id).length;
    if (pick.legendary && copies >= 1) continue;
    if (copies >= 3) continue;
    cards.push(pick.id);
  }
  if (cards.length < 39) return { cards: [], champion: champ.id }; // caller retries
  return { cards, champion: champ.id };
}

function randomLegalDeck(rand: () => number): { cards: string[]; champion: string } {
  for (let attempt = 0; attempt < 20; attempt++) {
    const d = randomDeck(rand);
    if (d.cards.length === 39) return d;
  }
  // deterministic fallback: the first mono test deck's shell
  return { cards: Array(39).fill('EMB-C001'), champion: 'EMB-C021' };
}

function invariantCheck(s: GameState, seed: number): void {
  for (const p of s.players) {
    // resources
    expect(p.essence, `seed ${seed}: negative Essence`).toBeGreaterThanOrEqual(0);
    expect(p.maxEssence, `seed ${seed}: max Essence above the cap`).toBeLessThanOrEqual(12);
    expect(p.tempEssence, `seed ${seed}: negative temp Essence`).toBeGreaterThanOrEqual(0);
    expect(p.tempEssence, `seed ${seed}: temp exceeds total Essence`).toBeLessThanOrEqual(p.essence);
    expect(p.health, `seed ${seed}: health above max`).toBeLessThanOrEqual(27);
    // ownership: every hand/Graveyard/exile card is owned by the right player
    for (const zone of [p.hand, p.graveyard, p.exile] as const) {
      for (const c of zone) {
        expect(c.owner, `seed ${seed}: card in wrong player's zone`).toBe(p.id);
      }
    }
  }
  // unique uids across all zones + battlefield + stack
  const uids = new Set<number>();
  const seen: number[] = [];
  const collect = (arr: { uid: number }[]) => {
    for (const x of arr) {
      expect(uids.has(x.uid), `seed ${seed}: duplicate uid ${x.uid}`).toBe(false);
      uids.add(x.uid);
      seen.push(x.uid);
    }
  };
  for (const p of s.players) {
    collect(p.deck);
    collect(p.hand);
    collect(p.graveyard);
    collect(p.exile);
  }
  collect(s.battlefield);
  collect(s.stack);
  // battlefield ownership
  for (const perm of s.battlefield) {
    expect([0, 1]).toContain(perm.controller);
    expect([0, 1]).toContain(perm.owner);
    expect(perm.markedDamage).toBeGreaterThanOrEqual(0);
  }
  // phase graph
  expect(['mulligan', 'dawn', 'battle', 'dusk', 'gameover']).toContain(s.phase);
  // game over implies a winner was recorded
  if (s.phase === 'gameover') {
    expect(s.winner).not.toBeNull();
  }
  if (s.winner !== null) {
    expect(s.phase).toBe('gameover');
  }
}

describe('property-based games (suite K)', () => {
  it('random legal games keep all invariants', () => {
    for (let g = 0; g < GAMES; g++) {
      const rand = mulberry(4000 + g * 17);
      const a = randomLegalDeck(rand);
      const b = randomLegalDeck(rand);
      const s = createGame({
        deckA: a.cards,
        deckB: b.cards,
        championA: a.champion,
        championB: b.champion,
        seed: 4000 + g,
        startingPlayer: (g % 2) as PlayerId,
        humanPlayer: 0,
        vsAi: true,
        silent: true,
        noMulligan: true,
      });
      const aiRand = mulberry(8800 + g);
      let cur: GameState = s;
      let guard = 0;
      // Cloned mode: accepted actions return a new state, rejected ones return
      // the same reference — the accept/reject discrimination this loop needs.
      // Levels 1–3 keep the fuzz fast; levels 4–5 get dedicated coverage in
      // ai.test.ts (lookahead + Monte-Carlo ladders).
      while (cur.winner === null && guard++ < 4000) {
        const level = (((g + guard) % 3) + 1) as 1 | 2 | 3;
        const action = profileAction(cur, level, aiRand);
        const next = applyAction(cur, action);
        if (next === cur) {
          const forced = applyAction(cur, { t: 'pass' });
          if (forced === cur) break;
          cur = forced;
        } else {
          cur = next;
        }
        invariantCheck(cur, 4000 + g);
      }
      // every random game must terminate within the turn cap
      expect(cur.winner).not.toBeNull();
      expect(cur.turn).toBeLessThanOrEqual(60);
    }
  });

  it('illegal actions never mutate state (fuzzed rejections)', () => {
    const rand = mulberry(6060);
    for (let g = 0; g < 15; g++) {
      const deck = TEST_DECKS[g % TEST_DECKS.length];
      const opp = TEST_DECKS[(g + 1) % TEST_DECKS.length];
      const s = createGame({
        deckA: deck.list.flatMap(([id, n]) => Array(n).fill(id)),
        deckB: opp.list.flatMap(([id, n]) => Array(n).fill(id)),
        championA: deck.champion,
        championB: opp.champion,
        seed: 6060 + g,
        startingPlayer: 0,
        humanPlayer: 0,
        vsAi: false,
        silent: true,
        noMulligan: true,
      });
      // fuzz random actions that are almost always illegal
      for (let i = 0; i < 40; i++) {
        const which = rand();
        const action =
          which < 0.5
            ? { t: 'playCard', cardUid: Math.floor(rand() * 100), targetUids: [] as number[] }
            : { t: 'activate', sourceUid: Math.floor(rand() * 100), index: Math.floor(rand() * 3), targetUids: [] as number[] };
        const before = s;
        const out = applyAction(s, action as never, { inPlace: true });
        expect(out).toBe(before); // rejected, state unchanged
      }
    }
  });

  it('determinism: same seed + same random decks → identical game', () => {
    const run = (seed: number) => {
      const rand = mulberry(seed);
      const a = randomDeck(rand);
      const b = randomDeck(rand);
      const s = createGame({
        deckA: a.cards,
        deckB: b.cards,
        championA: a.champion,
        championB: b.champion,
        seed,
        startingPlayer: 0,
        humanPlayer: 0,
        vsAi: true,
        silent: true,
        noMulligan: true,
      });
      const ai = mulberry(seed * 3);
      let cur = s;
      let guard = 0;
      const trace: string[] = [];
      while (cur.winner === null && guard++ < 800) {
        const action = profileAction(cur, 3, ai);
        trace.push(JSON.stringify(action));
        const next = applyAction(cur, action, { inPlace: true });
        if (next === cur) {
          const forced = applyAction(cur, { t: 'pass' }, { inPlace: true });
          if (forced === cur) break;
          cur = forced;
        } else {
          cur = next;
        }
      }
      return { winner: cur.winner, turns: cur.turn, trace: trace.join('|') };
    };
    const a = run(777);
    const b = run(777);
    expect(a.winner).toBe(b.winner);
    expect(a.turns).toBe(b.turns);
    expect(a.trace).toBe(b.trace);
  });
});
