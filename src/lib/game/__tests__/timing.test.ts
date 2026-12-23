import { describe, it, expect } from 'vitest';
import { createGame, applyAction } from '../engine';
import { runSBA } from '../sba';
import { createPermFromId, fireSummonedTriggers } from '../effects';
import { fireEvent } from '../core';
import type { GameState, PlayerId } from '../types';
import {
  makeGame,
  giveCard,
  maxEssence,
  skipToTurn,
  resolveStack,
  mkCreature,
  startBattle,
} from '../../testing/helpers';

// ============================================================
// Dawn / Battle / Dusk timing (spec §17):
//  - any card playable during Dawn is also playable during Dusk
//  - Interventions are castable in every priority window
//  - rites tick at their declared interval (Dawn or Dusk)
//  - until-Dusk effects expire at end of turn
// plus the core set's new mechanics: Last Stand, Temporal Snare,
// Bloodbrand, Volcanic Rupture, Burning Thicket, Greatroot
// Enclave, Sanctuary of the Seven Oaths.
// ============================================================

function pass(s: GameState): GameState {
  return applyAction(s, { t: 'pass' });
}

/** advance to the current turn's Dusk window (auto-declining empty attacks) */
function toDuskWindow(s0: GameState): GameState {
  let cur = s0;
  let guard = 0;
  while (!(cur.phase === 'dusk' && cur.step === 'dusk-window') && guard++ < 40) {
    cur = pass(cur);
    if (cur.pending?.kind === 'attackers') cur = applyAction(cur, { t: 'attackers', attacks: [] });
    if (cur.pending?.kind === 'blockers') cur = applyAction(cur, { t: 'blockers', blocks: [] });
  }
  return cur;
}

function setHand(s: GameState, player: PlayerId, cardId: string, uid: number): void {
  giveCard(s, player, cardId, uid);
  s.players[player].hand = s.players[player].hand
    .filter((c) => c.uid !== uid)
    .concat([{ uid, cardId, owner: player }]);
}

describe('Dusk: any card playable during Dawn is playable during Dusk', () => {
  it('allows the active player to summon a Creature during their Dusk window', () => {
    let s = makeGame();
    s = skipToTurn(s, 1);
    expect(s.active).toBe(0); // human (starting player) Dawn window
    setHand(s, 0, 'EMB-C001', 9101);
    maxEssence(s, 0);
    const inDawn = applyAction(s, { t: 'playCard', cardUid: 9101, targetUids: [] });
    expect(inDawn).not.toBe(s); // legal during Dawn…

    let s2 = makeGame({ seed: 7 });
    s2 = skipToTurn(s2, 1);
    setHand(s2, 0, 'EMB-C001', 9102);
    maxEssence(s2, 0);
    const dusk = toDuskWindow(s2);
    expect(dusk.phase).toBe('dusk');
    expect(dusk.step).toBe('dusk-window');
    expect(dusk.pending?.player).toBe(0);
    const inDusk = applyAction(dusk, { t: 'playCard', cardUid: 9102, targetUids: [] });
    expect(inDusk).not.toBe(dusk); // …and equally legal during Dusk
    const resolved = resolveStack(inDusk);
    expect(resolved.battlefield.some((p) => p.cardId === 'EMB-C001' && p.controller === 0)).toBe(true);
  });

  it('allows Temples and Rites during Dusk', () => {
    let s = makeGame({ seed: 11 });
    s = skipToTurn(s, 1);
    setHand(s, 0, 'EMB-T001', 9103); // temple
    setHand(s, 0, 'EMB-R003', 9104); // Siege of Cinders (dawn countdown 2)
    maxEssence(s, 0);
    s = toDuskWindow(s);
    const withTemple = applyAction(s, { t: 'playCard', cardUid: 9103, targetUids: [] });
    expect(withTemple).not.toBe(s);
    const r1 = resolveStack(withTemple);
    const withRite = applyAction(r1, { t: 'playCard', cardUid: 9104, targetUids: [] });
    expect(withRite).not.toBe(r1);
    const r2 = resolveStack(withRite);
    expect(r2.battlefield.some((p) => p.cardId === 'EMB-T001' && p.controller === 0)).toBe(true);
    expect(r2.battlefield.some((p) => p.cardId === 'EMB-R003' && p.controller === 0)).toBe(true);
  });

  it('rejects non-Interventions from the NON-active player during Dusk', () => {
    let s = makeGame({ seed: 13 });
    s = skipToTurn(s, 2); // the opponent's turn (turn 2)
    const otherPlayer: PlayerId = s.active === 0 ? 1 : 0;
    setHand(s, otherPlayer, 'EMB-C001', 9105);
    s.players[otherPlayer].essence = 10;
    // reach the active player's Dusk window with the window pending on the other player
    let cur = s;
    let guard = 0;
    while (guard++ < 60) {
      cur = pass(cur);
      if (cur.phase === 'dusk' && cur.step === 'dusk-window' && cur.pending?.player === otherPlayer) break;
      if (cur.pending?.kind === 'attackers') cur = applyAction(cur, { t: 'attackers', attacks: [] });
      if (cur.pending?.kind === 'blockers') cur = applyAction(cur, { t: 'blockers', blocks: [] });
    }
    const out = applyAction(cur, { t: 'playCard', cardUid: 9105, targetUids: [] });
    expect(out).toBe(cur); // rejected: only the active player may play permanents
  });

  it('creatures summoned during Dusk are sick until their controller\u2019s next Dawn', () => {
    let s = makeGame({ seed: 17 });
    s = skipToTurn(s, 1);
    setHand(s, 0, 'EMB-C001', 9106);
    maxEssence(s, 0);
    s = toDuskWindow(s);
    const cast = applyAction(s, { t: 'playCard', cardUid: 9106, targetUids: [] });
    const resolved = resolveStack(cast);
    const summon = resolved.battlefield.find((p) => p.cardId === 'EMB-C001' && p.controller === 0)!;
    expect(summon.sick).toBe(true);
    const later = skipToTurn(resolved, 3); // human's second Dawn
    const ready = later.battlefield.find((p) => p.uid === summon.uid)!;
    expect(ready.sick).toBe(false);
    expect(ready.exhausted).toBe(false);
  });

  it('Interventions remain castable during the opponent\u2019s Dawn window', () => {
    let s = makeGame({ seed: 19 });
    s = skipToTurn(s, 2);
    const otherPlayer: PlayerId = s.active === 0 ? 1 : 0;
    setHand(s, otherPlayer, 'RAD-S001', 9107); // Gentle Restoration (no target)
    s.players[otherPlayer].essence = 10;
    s.players[otherPlayer].health = 20;
    let cur = s;
    // pass until the priority window reaches the non-active player
    let guard = 0;
    while (!(cur.pending?.kind === 'priority' && cur.pending.player === otherPlayer) && guard++ < 10) {
      cur = pass(cur);
    }
    const out = applyAction(cur, { t: 'playCard', cardUid: 9107, targetUids: [] });
    expect(out).not.toBe(cur);
    const r = resolveStack(out);
    expect(r.players[otherPlayer].health).toBe(23);
  });
});

describe('Rite countdown intervals', () => {
  it('Dawn-interval rites tick at the controller\u2019s Dawn and complete', () => {
    let s = makeGame({ seed: 23 });
    s = skipToTurn(s, 1);
    setHand(s, 0, 'EMB-R003', 9108); // Siege of Cinders: dawn countdown 2 → 5 dmg
    maxEssence(s, 0);
    const cast = applyAction(s, { t: 'playCard', cardUid: 9108, targetUids: [] });
    const r0 = resolveStack(cast);
    expect(r0.battlefield.find((p) => p.cardId === 'EMB-R003')?.counters).toBe(2);
    const t3 = skipToTurn(r0, 3); // our second Dawn: ticked once
    expect(t3.battlefield.find((p) => p.cardId === 'EMB-R003')?.counters).toBe(1);
    const t5 = skipToTurn(t3, 5); // our third Dawn: completes
    expect(t5.battlefield.some((p) => p.cardId === 'EMB-R003')).toBe(false);
    expect(t5.players[1].health).toBe(27 - 5);
  });

  it('Dusk-interval rites tick at the controller\u2019s Dusk', () => {
    let s = makeGame({ seed: 29 });
    s = skipToTurn(s, 1);
    setHand(s, 0, 'EMB-R004', 9109); // The Final Inferno: dusk countdown 2 → 3 dmg creatures + 4 dmg champion
    maxEssence(s, 0);
    const cast = applyAction(s, { t: 'playCard', cardUid: 9109, targetUids: [] });
    const r0 = resolveStack(cast);
    expect(r0.battlefield.find((p) => p.cardId === 'EMB-R004')?.counters).toBe(2);
    // end of our turn 1: ticked to 1
    const t2 = skipToTurn(r0, 2);
    expect(t2.battlefield.find((p) => p.cardId === 'EMB-R004')?.counters).toBe(1);
    // end of our turn 3: completes → 4 damage to the opposing Champion
    const t4 = skipToTurn(t2, 4);
    expect(t4.battlefield.some((p) => p.cardId === 'EMB-R004')).toBe(false);
    expect(t4.players[1].health).toBe(27 - 4);
  });
});

describe('new core-set mechanics', () => {
  it('Last Stand: shielded creatures cannot be destroyed by damage until Dusk', () => {
    let s = makeGame();
    mkCreature(s, 0, 2, 2);
    setHand(s, 0, 'RAD-S012', 9111);
    maxEssence(s, 0);
    s = resolveStack(applyAction(s, { t: 'playCard', cardUid: 9111, targetUids: [] }));
    const mine = s.battlefield.find((p) => p.controller === 0 && p.cameFrom === 'effect')!;
    expect(mine.shielded).toBe(true);
    mine.markedDamage = 5; // lethal damage is marked…
    const out = applyAction(s, { t: 'pass' });
    expect(out.battlefield.some((p) => p.uid === mine.uid)).toBe(true); // …but SBA does not destroy it
    // after the Dusk cleanup the shield and the marked damage are gone
    const later = skipToTurn(s, 2);
    const survivor = later.battlefield.find((p) => p.uid === mine.uid);
    expect(survivor?.shielded ?? false).toBe(false);
    expect(survivor?.markedDamage ?? 1).toBe(0);
  });

  it('Temporal Snare: the target does not ready at its controller\u2019s next Dawn', () => {
    let s = makeGame();
    mkCreature(s, 1, 3, 3);
    setHand(s, 0, 'ARC-S009', 9112);
    maxEssence(s, 0);
    s = resolveStack(applyAction(s, { t: 'playCard', cardUid: 9112, targetUids: [s.battlefield.find((p) => p.controller === 1 && p.cameFrom === 'effect')!.uid] }));
    const enemy = s.battlefield.find((p) => p.controller === 1 && p.cameFrom === 'effect')!;
    expect(enemy.exhausted).toBe(true);
    expect(enemy.stunNextDawn).toBe(true);
    const t2 = skipToTurn(s, 2); // player 1's Dawn — the creature must stay exhausted
    const still = t2.battlefield.find((p) => p.uid === enemy.uid)!;
    expect(still.exhausted).toBe(true);
    expect(still.stunNextDawn).toBe(false); // consumed
    const t4 = skipToTurn(t2, 4); // player 1's next Dawn — recovered
    const recovered = t4.battlefield.find((p) => p.uid === enemy.uid)!;
    expect(recovered.exhausted).toBe(false);
  });

  it('Bloodbrand: when the marked creature dies this turn, the opposing Champion takes the damage', () => {
    let s = makeGame();
    mkCreature(s, 1, 3, 3);
    setHand(s, 0, 'MUL-EU-S01', 9113);
    maxEssence(s, 0);
    s = resolveStack(applyAction(s, { t: 'playCard', cardUid: 9113, targetUids: [s.battlefield.find((p) => p.controller === 1 && p.cameFrom === 'effect')!.uid] }));
    const victim = s.battlefield.find((p) => p.controller === 1 && p.cameFrom === 'effect')!;
    expect(victim.deathMark).toEqual({ by: 0, dmg: 2 });
    victim.markedDamage = 3; // now lethal
    runSBA(s); // state-based actions destroy the lethally damaged creature
    expect(s.battlefield.some((p) => p.uid === victim.uid)).toBe(false);
    expect(s.players[1].health).toBe(27 - 2);
  });

  it('Volcanic Rupture deals 3 damage to each attacking creature', () => {
    let s = makeGame();
    s = skipToTurn(s, 2); // opponent's turn
    const created = mkCreature(s, 1, 4, 4);
    created.sick = false;
    created.exhausted = false;
    s = startBattle(s); // advance to the declare-attackers window
    expect(s.pending?.kind).toBe('attackers');
    const declared = applyAction(s, { t: 'attackers', attacks: [{ uid: created.uid, target: 'champion' }] });
    const withResponse = resolveStack(applyAction(declared, { t: 'pass' }));
    const attackerUid = withResponse.battlefield.find((p) => p.controller === 1 && p.cameFrom === 'effect')?.uid;
    setHand(withResponse, 0, 'EMB-S008', 9114); // Volcanic Rupture
    maxEssence(withResponse, 0);
    const cast = applyAction(withResponse, { t: 'playCard', cardUid: 9114, targetUids: [] });
    expect(cast).not.toBe(withResponse);
    const done = resolveStack(cast);
    const attacked = done.battlefield.find((p) => p.uid === attackerUid);
    expect(attacked?.markedDamage).toBe(3);
  });

  it('Burning Thicket requires three or more creatures', () => {
    let s = makeGame();
    setHand(s, 0, 'MUL-EV-S01', 9115);
    maxEssence(s, 0);
    mkCreature(s, 0, 1, 1);
    mkCreature(s, 0, 1, 1);
    const rejected = applyAction(s, { t: 'playCard', cardUid: 9115, targetUids: [] });
    expect(rejected).toBe(s);
    mkCreature(s, 0, 2, 2); // third creature
    const accepted = applyAction(s, { t: 'playCard', cardUid: 9115, targetUids: [] });
    expect(accepted).not.toBe(s);
  });

  it('Greatroot Enclave only fires for Creatures costing 4 or more', () => {
    let s = makeGame();
    createPermFromId(s, 'VRD-T003', 0, 0, 'effect'); // the Enclave
    const cheap = createPermFromId(s, 'VRD-C001', 0, 0, 'effect'); // Rootling (cost 1)
    fireSummonedTriggers(s, cheap);
    s = resolveStack(s);
    expect(s.battlefield.filter((p) => p.cardId === 'TKN-SPIRIT').length).toBe(0); // no token
    const big = createPermFromId(s, 'VRD-C015', 0, 0, 'effect'); // Ancient Forest Titan (cost 6)
    fireSummonedTriggers(s, big);
    s = resolveStack(s);
    expect(s.battlefield.filter((p) => p.cardId === 'TKN-SPIRIT').length).toBe(1); // token!
  });

  it('Sanctuary of the Seven Oaths fires when your creature survives combat damage', () => {
    const s = makeGame();
    createPermFromId(s, 'RAD-T003', 0, 0, 'effect'); // the Sanctuary
    const survivor = mkCreature(s, 0, 3, 5);
    s.players[0].health = 20;
    fireEvent(s, 0, 'survivedCombat', { permUid: survivor.uid });
    const healed = resolveStack(applyAction(s, { t: 'pass' }));
    expect(healed.players[0].health).toBe(22);
  });
});
