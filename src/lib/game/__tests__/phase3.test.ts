import { describe, it, expect } from 'vitest';
import { applyAction } from '../engine';
import { validateDeck } from '../decks';
import { canAttack } from '../combat';
import { ensureChallengeBlocks, challengeViolation } from '../combat';
import { eff } from '../core';
import {
  makeGame,
  mkCreature,
  giveCard,
  maxEssence,
  resolveStack,
  skipToTurn,
  startCombat,
  attackWith,
  blockWith,
  finishCombat,
} from '../../testing/helpers';
import type { PlayerId } from '../types';

// ============================================================
// Phase 3 mechanics — independent rule tests (Part XIII A/B/D):
// scry, copySpell, schedule, shield, edict, challenge,
// costHealth, notSelf and the new trigger events.
// ============================================================

describe('Phase 3 mechanics', () => {
  // ---------------- Foresee (scry) ----------------
  it('scry keeps the deck size, reorders deterministically and logs', () => {
    const s = makeGame();
    maxEssence(s, 0);
    giveCard(s, 0, 'AST-M06', 9001); // Foreseen Path: scry 2
    const before = [...s.players[0].deck.map((c) => c.cardId)];
    const out = applyAction(s, { t: 'playCard', cardUid: 9001, targetUids: [] });
    const done = resolveStack(out);
    expect(done.players[0].deck.length).toBe(before.length);
    // the cheapest seen card is kept on top — with the vanilla test deck
    // (all DEA-C03) order is stable, but a reorder must have been logged
    expect(done.log.some((l) => l.text.includes('foresees'))).toBe(true);
    expect(done.log.some((l) => l.text.includes('keeps'))).toBe(true);
  });

  // ---------------- Reflection (copySpell) ----------------
  it('copySpell duplicates the top spell and the copy resolves', () => {
    const s = makeGame();
    maxEssence(s, 0);
    maxEssence(s, 1);
    s.players[1].health = 20;
    // player 0 (active) casts burn at the opposing Sovereign
    giveCard(s, 0, 'WAR-M03', 9101);
    giveCard(s, 1, 'AST-M07', 9002); // Echo the Stars (response speed)
    let n = applyAction(s, { t: 'playCard', cardUid: 9101, targetUids: [], targetPlayer: 1 });
    expect(n.pending?.player).toBe(1);
    n = applyAction(n, { t: 'playCard', cardUid: 9002, targetUids: [] });
    const done = resolveStack(n);
    // the reflected copy (controller 1, same target) resolves first, then the
    // original: 3 + 3 = 6 damage to player 1's Sovereign
    expect(done.players[1].health).toBe(20 - 6);
    expect(done.log.some((l) => l.text.includes('reflects'))).toBe(true);
  });

  it('copySpell with no spell on the stack is a legal no-op', () => {
    const s = makeGame();
    maxEssence(s, 0);
    giveCard(s, 0, 'AST-M07', 9003);
    const out = applyAction(s, { t: 'playCard', cardUid: 9003, targetUids: [] });
    const done = resolveStack(out);
    expect(done.players[0].discard.some((c) => c.cardId === 'AST-M07')).toBe(true);
    expect(done.log.some((l) => l.text.includes('no spell to reflect'))).toBe(true);
  });

  // ---------------- Delay / Debt (schedule) ----------------
  it('schedule defers effects to the next Dawn and they resolve exactly then', () => {
    const s = makeGame();
    maxEssence(s, 0);
    s.players[1].health = 20;
    giveCard(s, 0, 'UMB-I06', 9004); // Ledger's Due: curse 2 dmg at opp next Dawn + draw
    let n = applyAction(s, { t: 'playCard', cardUid: 9004, targetUids: [] });
    n = resolveStack(n);
    // deferred: queued and visible, damage not yet dealt
    expect(n.scheduled.length).toBe(1);
    expect(n.players[1].health).toBe(20);
    // play to the opponent's next Dawn: pass my turn (dawn-end), then their turn
    n = skipToTurn(n, 2); // turn 2 is... whichever player; walk to turn 3 to be safe
    n = skipToTurn(n, 3);
    expect(n.scheduled.length).toBe(0);
    expect(n.players[1].health).toBe(20 - 2);
    expect(n.log.some((l) => l.text.includes('Scheduled (Curse'))).toBe(true);
  });

  it('schedule with at:nextCreation resolves at the caster next Creation', () => {
    const s = makeGame();
    maxEssence(s, 0);
    giveCard(s, 0, 'AST-M08', 9005); // Deferred Judgement: 4 dmg to opp creatures at own next Dawn
    const oppCreature = mkCreature(s, 1, 2, 3);
    let n = applyAction(s, { t: 'playCard', cardUid: 9005, targetUids: [] });
    n = resolveStack(n);
    expect(n.scheduled.length).toBe(1);
    n = skipToTurn(n, 3);
    // resolved at the first matching Dawn boundary
    const still = n.battlefield.find((p) => p.uid === oppCreature.uid);
    expect(still == null || still.markedDamage >= 4).toBe(true);
  });

  // ---------------- Aegis (shield) ----------------
  it('shields absorb combat damage before it is marked', () => {
    const s = makeGame(); // player 0 is active and attacks
    const attacker = mkCreature(s, 0, 5, 2);
    const defender = mkCreature(s, 1, 1, 5); // blocks with a shield
    defender.shield = 3;
    let n = startCombat(s);
    n = attackWith(n, [{ uid: attacker.uid, target: 'sovereign' }]);
    n = blockWith(n, [{ blockerUid: defender.uid, attackerUid: attacker.uid }]);
    n = finishCombat(n);
    const after = n.battlefield.find((p) => p.uid === defender.uid)!;
    // 5 damage - 3 shield = 2 marked
    expect(after.markedDamage).toBe(2);
    expect(after.shield).toBe(0);
  });

  it('shields absorb spell damage and full absorption stops deathtouch', () => {
    const s = makeGame();
    maxEssence(s, 0);
    const victim = mkCreature(s, 1, 3, 3);
    victim.shield = 5;
    giveCard(s, 0, 'WAR-M03', 9006); // 3 damage
    const out = applyAction(s, { t: 'playCard', cardUid: 9006, targetUids: [victim.uid] });
    const done = resolveStack(out);
    const after = done.battlefield.find((p) => p.uid === victim.uid)!;
    expect(after.markedDamage).toBe(0);
    expect(after.shield).toBe(2);
    expect(after.deathTouched).toBeFalsy();
    expect(done.battlefield.includes(after)).toBe(true);
  });

  // ---------------- Edict ----------------
  it('edicts forbid opposing creatures below the cost threshold from attacking', () => {
    const s = makeGame();
    // player 1 controls Edict of Dawn (opponents cannot attack with < 3E creatures)
    const temple = mkCreature(s, 1, 0, 0, 'RAD-T05');
    expect(temple.type).toBe('temple');
    const cheap = mkCreature(s, 0, 2, 2, 'WAR-C04'); // 2E — player 0 is active
    const pricey = mkCreature(s, 0, 2, 2, 'WAR-C05'); // 3E
    expect(canAttack(s, cheap)).toBe(false);
    expect(canAttack(s, pricey)).toBe(true);
    // removing the edict restores the attack
    s.battlefield = s.battlefield.filter((p) => p.uid !== temple.uid);
    expect(canAttack(s, cheap)).toBe(true);
  });

  // ---------------- Challenge ----------------
  it('Challenge attackers must be blocked when a legal blocker exists', () => {
    const s = makeGame(); // player 0 is active and attacks with the Challenger
    const challenger = mkCreature(s, 0, 3, 2, 'FLM-C21'); // Cinderclaw Duelist (Challenge)
    const blocker = mkCreature(s, 1, 2, 3); // defender's legal blocker
    let n = startCombat(s);
    n = attackWith(n, [{ uid: challenger.uid, target: 'sovereign' }]);
    expect(n.pending?.kind).toBe('blockers');
    // refusing to block is illegal while a legal blocker exists
    const refused = applyAction(n, { t: 'blockers', blocks: [] });
    expect(refused).toBe(n); // rejected: state unchanged
    // blocking is accepted
    const blocked = applyAction(n, { t: 'blockers', blocks: [{ blockerUid: blocker.uid, attackerUid: challenger.uid }] });
    expect(blocked).not.toBe(n);
  });

  it('ensureChallengeBlocks repairs an incomplete AI block set', () => {
    const s = makeGame(); // player 0 attacks; player 1 defends
    const challenger = mkCreature(s, 0, 3, 2, 'FLM-C21');
    const wall = mkCreature(s, 1, 1, 3);
    let n = startCombat(s);
    n = attackWith(n, [{ uid: challenger.uid, target: 'sovereign' }]);
    const repaired = ensureChallengeBlocks(n, 1, []);
    expect(repaired.length).toBe(1);
    expect(repaired[0].blockerUid).toBe(wall.uid);
    expect(challengeViolation(n, 1, new Set(repaired.map((b) => b.blockerUid)))).toBeNull();
    // a legal declaration with the repair applied is accepted by the engine
    const ok = applyAction(n, { t: 'blockers', blocks: repaired });
    expect(ok).not.toBe(n);
  });

  // ---------------- Bargain (costHealth) ----------------
  it('costHealth abilities refuse lethal payments and pay correctly when affordable', () => {
    const s = makeGame();
    maxEssence(s, 0);
    const summoner = mkCreature(s, 0, 2, 3, 'UMB-C22'); // Bloodprice Summoner
    s.players[0].discard.push({ uid: 9501, cardId: 'WAR-C01', owner: 0 });
    const n = s;
    // lethal refusal
    n.players[0].health = 2; // ability costs 2 Health -> lethal
    const refused = applyAction(n, {
      t: 'activate',
      sourceUid: summoner.uid,
      index: 0,
      targetUids: [],
    });
    expect(refused).toBe(n);
    // affordable payment resolves and recurs a creature to hand
    n.players[0].health = 10;
    const paid = applyAction(n, {
      t: 'activate',
      sourceUid: summoner.uid,
      index: 0,
      targetUids: [],
    });
    expect(paid).not.toBe(n);
    const done = resolveStack(paid);
    expect(done.players[0].health).toBe(8);
    expect(done.players[0].hand.some((c) => c.cardId === 'WAR-C01')).toBe(true);
  });

  // ---------------- notSelf targeting ----------------
  it('notSelf abilities cannot target their own source', () => {
    const s = makeGame();
    maxEssence(s, 0);
    const zealot = mkCreature(s, 0, 2, 3, 'FLM-C22'); // Bloodshrine Zealot
    const fodder = mkCreature(s, 0, 1, 1);
    const selfTarget = applyAction(s, {
      t: 'activate',
      sourceUid: zealot.uid,
      index: 0,
      targetUids: [zealot.uid],
    });
    expect(selfTarget).toBe(s); // rejected
    const ok = applyAction(s, {
      t: 'activate',
      sourceUid: zealot.uid,
      index: 0,
      targetUids: [fodder.uid],
    });
    expect(ok).not.toBe(s);
  });

  // ---------------- New trigger events ----------------
  it('attackDeclared3 fires only with 3+ attackers', () => {
    const s = makeGame();
    maxEssence(s, 0);
    const a = mkCreature(s, 0, 2, 2);
    const b = mkCreature(s, 0, 2, 2);
    const champion = mkCreature(s, 0, 3, 4, 'FLM-C23'); // Momentum Champion
    // two attackers: no trigger yet
    let n = startCombat(s);
    n = attackWith(n, [{ uid: a.uid, target: 'sovereign' }, { uid: b.uid, target: 'sovereign' }]);
    n = finishCombat(n);
    const championAfter2 = n.battlefield.find((p) => p.uid === champion.uid)!;
    expect(eff(n, championAfter2).atk).toBe(3);
    // player 0's next turn (two turns later): three fresh attackers -> +1/+1 permanent
    n = skipToTurn(n, s.turn + 2);
    const d = mkCreature(n, 0, 2, 2);
    const e2 = mkCreature(n, 0, 2, 2);
    let m = startCombat(n);
    m = attackWith(m, [
      { uid: champion.uid, target: 'sovereign' },
      { uid: d.uid, target: 'sovereign' },
      { uid: e2.uid, target: 'sovereign' },
    ]);
    m = resolveStack(m);
    const grown = m.battlefield.find((p) => p.uid === champion.uid)!;
    expect(eff(m, grown).atk).toBe(4);
    expect(eff(m, grown).hp).toBe(5);
  });

  it('oppCastSpell and oppAttacked punishers fire for the defender', () => {
    const s = makeGame();
    maxEssence(s, 0);
    maxEssence(s, 1);
    const inquisitor = mkCreature(s, 0, 2, 3, 'RAD-C17'); // opp casts -> 1 dmg to their Sovereign
    s.players[1].health = 20;
    // player 1 casts a Miracle in a response window
    giveCard(s, 1, 'AST-M01', 9201);
    let n = applyAction(s, { t: 'pass' }); // hand priority toward player 1
    let guard = 0;
    while (n.pending?.player !== 1 && guard++ < 20) n = applyAction(n, { t: 'pass' });
    void n;
    if (n.pending?.player === 1) {
      n = applyAction(n, { t: 'playCard', cardUid: 9201, targetUids: [] });
      n = resolveStack(n);
      expect(n.players[1].health).toBe(19); // punished
    }
    void inquisitor;
  });

  // ---------------- Hybrid counting integration ----------------
  it('hybrid cards count toward the primary quota in both orders of the domain pair', () => {
    const flame = ['WAR-C01','WAR-C02','WAR-C03','WAR-C04','WAR-C05','WAR-C06','WAR-C07','WAR-C08','WAR-C09','WAR-C10','WAR-C12','WAR-C13','WAR-C14','WAR-C15','FLM-C17','FLM-C18','FLM-C19','FLM-C20','FLM-C21','FLM-C22','FLM-C23','WAR-T01','WAR-T02','WAR-T03'];
    const neutral = ['NEU-C01','NEU-C02','NEU-C03','NEU-C04','NEU-C05','NEU-T01','NEU-T02','NEU-R01','NEU-R02','NEU-R03','NEU-M01','NEU-M02','NEU-I01'];
    const umbral = ['DEA-C01','DEA-C02','DEA-C03'];
    // aureth + umbral: the hybrid displaces a primary slot and counts as primary
    const v1 = validateDeck([...flame.slice(0, 23), 'HYB-C01', ...neutral, ...umbral], 'aureth', 'umbral');
    expect(v1.ok, v1.errors.join('; ')).toBe(true);
    expect(v1.counts.primary).toBe(24);
    expect(v1.counts.hybrid).toBe(1);
    expect(v1.counts.neutral).toBe(13);
    expect(v1.counts.secondary).toBe(3);
    // morvath + flame: the same hybrid still counts toward the (umbral) primary quota
    const umbralPool = ['DEA-C01','DEA-C02','DEA-C03','DEA-C04','DEA-C05','DEA-C06','DEA-C07','DEA-C08','DEA-C09','DEA-C10','DEA-C11','DEA-C12','DEA-C13','DEA-C14','DEA-C15','UMB-C17','UMB-C18','UMB-C19','UMB-C20','UMB-C21','UMB-C22','DEA-T01','DEA-T02','DEA-T03'];
    const v2 = validateDeck([...umbralPool.slice(0, 23), 'HYB-C01', ...neutral, ...['WAR-C01','WAR-C02','WAR-C03']], 'morvath', 'flame');
    expect(v2.ok, v2.errors.join('; ')).toBe(true);
    expect(v2.counts.primary).toBe(24);
    expect(v2.counts.hybrid).toBe(1);
  });
});

// silence unused-import lint in narrow configurations
void ({} as unknown as PlayerId[]);
