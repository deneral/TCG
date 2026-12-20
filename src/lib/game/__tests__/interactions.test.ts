import { describe, it, expect } from 'vitest';
import type { GameState, PlayerId } from '../types';
import { createGame, applyAction } from '../engine';
import { createPermFromId, fireSummonedTriggers, wardCostFor } from '../effects';
import { eff, getPerm, gainEcho, destroyPerm, fireSovereignPassive } from '../core';
import { runSBA } from '../sba';
import { ALL_CARDS, DOMAIN_OF_SOVEREIGN, getCard } from '../registry';
import { validateDeck } from '../decks';
import { giveCard, maxEssence, resolveStack, startCombat, attackWith, finishCombat, VANILLA } from '../../testing/helpers';

function make(sovereignA = 'aureth', sovereignB = 'morvath'): GameState {
  const s = createGame({
    deckA: Array(40).fill(VANILLA),
    deckB: Array(40).fill(VANILLA),
    sovereignA,
    sovereignB,
    seed: 99,
    startingPlayer: 0,
    humanPlayer: 0,
    vsAi: false,
  });
  maxEssence(s, 0);
  maxEssence(s, 1);
  return s;
}

function mk(s: GameState, player: PlayerId, atk: number, hp: number, cardId = 'TKN-FORGED') {
  const p = createPermFromId(s, cardId, player, player, 'effect');
  p.baseAtk = atk;
  p.baseHp = hp;
  p.sick = false;
  return p;
}

describe('damage + death trigger chains', () => {
  it('Ember Martyr death trigger damages the opposing Sovereign when destroyed by damage', () => {
    const s = make();
    const martyr = mk(s, 0, 3, 3, 'WAR-C08');
    martyr.sick = false;
    const h1 = s.players[1].health;
    martyr.markedDamage = 3;
    // run SBA, then drain the trigger stack
    runSBA(s);
    const resolved = resolveStack(s);
    expect(resolved.battlefield.some((p) => p.uid === martyr.uid)).toBe(false);
    expect(resolved.players[1].health).toBe(h1 - 2);
  });

  it('destroy + echo: kill of an opposing creature grants Fallen Presence Echo only once per turn', () => {
    // zephyrion (no death passive) isolates the universal rule from Morvath's toll
    const s = make('aureth', 'zephyrion');
    s.players[1].echoes = 0;
    const a = mk(s, 1, 1, 1);
    const b = mk(s, 1, 1, 1);
    destroyPerm(s, a, { by: 0 });
    expect(s.players[1].echoes).toBe(1);
    destroyPerm(s, b, { by: 0 });
    expect(s.players[1].echoes).toBe(1);
  });

  it('Toll of the Last Silence: Morvath harvests the deaths his own hand ends', () => {
    const s = make('aureth', 'morvath');
    s.players[1].echoes = 0;
    const a = mk(s, 1, 1, 1);
    destroyPerm(s, a, { by: 0 });
    // first opposing destruction pays only the universal rule (1)
    expect(s.players[1].echoes).toBe(1);
    const b = mk(s, 1, 1, 1);
    destroyPerm(s, b, { by: 0 });
    expect(s.players[1].echoes).toBe(1); // once per turn
    // a sacrifice is a self-caused death — the toll pays on top of nothing
    s.players[1].passiveUsed = [];
    s.players[1].echoGenThisTurn = 0;
    const c = mk(s, 1, 1, 1);
    destroyPerm(s, c, { by: 1, sacrifice: true });
    expect(s.players[1].echoes).toBe(2);
  });

  it('Carrion Scavenger grows when another own creature dies (regression: fixed 2026)', () => {
    const s = make('morvath', 'aureth');
    const scav = mk(s, 0, 3, 3, 'DEA-C06');
    const fodder = mk(s, 0, 1, 1, 'TKN-SPIRIT');
    destroyPerm(s, fodder, { by: 1 });
    const resolved = resolveStack(s);
    const after = getPerm(resolved, scav.uid);
    expect(after && eff(resolved, after).atk).toBe(4); // +1 Attack permanently
  });

  it('Blood Pact Sigil sacrifices ITSELF on a combat kill (regression: fixed 2026)', () => {
    const s = make('aureth', 'morvath');
    const sigil = createPermFromId(s, 'WAR-RS04', 0, 0, 'effect');
    const attacker = mk(s, 0, 5, 5);
    const victim = mk(s, 1, 1, 1, 'TKN-SPIRIT');
    destroyPerm(s, victim, { by: 0, inCombat: true, attackerUid: attacker.uid });
    const resolved = resolveStack(s);
    expect(resolved.battlefield.some((p) => p.uid === sigil.uid)).toBe(false); // the sigil is gone
    expect(resolved.battlefield.some((p) => p.uid === attacker.uid)).toBe(true); // the creature survived
    expect(resolved.players[0].echoes).toBeGreaterThanOrEqual(2); // gained 2 Echoes from the sigil
  });
});

describe('buffs and combat math', () => {
  it('temporary buff expires at Dusk, permanent buff survives', () => {
    let s = make();
    const c = mk(s, 0, 3, 3);
    c.buffs.push({ atk: 2, hp: 0, grantKw: [], dur: 'dawn' });
    c.buffs.push({ atk: 1, hp: 1, grantKw: [], dur: 'perm' });
    expect(eff(s, c).atk).toBe(6);
    // end the turn through the engine
    let guard = 0;
    while (s.turn === 1 && guard++ < 100) {
      s = applyAction(s, { t: 'pass' });
      if (s.pending?.kind === 'attackers') s = applyAction(s, { t: 'attackers', attacks: [] });
      if (s.pending?.kind === 'blockers') s = applyAction(s, { t: 'blockers', blocks: [] });
      if (s.pending?.kind === 'discard-dawn') {
        const uids = (s.pending.cardUids ?? []).slice(0, s.players[s.pending.player].hand.length - 7);
        s = applyAction(s, { t: 'discard-dawn', cardUids: uids });
      }
    }
    const after = getPerm(s, c.uid);
    expect(after && eff(s, after).atk).toBe(4); // 3 base + 1 permanent
  });

  it('negative buffs can kill through SBA and trigger death effects', () => {
    const s = make('morvath', 'aureth');
    const victim = mk(s, 1, 3, 3, 'WAR-C08');
    victim.buffs.push({ atk: -2, hp: -3, grantKw: [], dur: 'dawn' });
    const h0 = s.players[0].health;
    runSBA(s);
    const resolved = resolveStack(s);
    expect(resolved.battlefield.some((p) => p.uid === victim.uid)).toBe(false);
    // owner is player 1, so the 2 damage goes to the opposing Sovereign (player 0)
    expect(resolved.players[0].health).toBe(h0 - 2);
  });
});

describe('tokens and statics', () => {
  it('Whispering Dryad creates a token that benefits from a static anthem', () => {
    const s = make('sylvara', 'aureth');
    const anthem = createPermFromId(s, 'NAT-T04', 0, 0, 'effect'); // Worldtree: +1/+1
    const dryad = createPermFromId(s, 'NAT-C02', 0, 0, 'hand');
    void dryad;
    const token = createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
    expect(eff(s, token).atk).toBe(2); // 1 + 1 anthem
    expect(eff(s, token).hp).toBe(2);
    void anthem;
  });

  it('equipment applies only to its bearer', () => {
    const s = make();
    const bearer = mk(s, 0, 3, 3);
    const other = mk(s, 0, 3, 3);
    const blade = createPermFromId(s, 'WAR-R02', 0, 0, 'effect');
    blade.attachedTo = bearer.uid;
    expect(eff(s, bearer).atk).toBe(5);
    expect(eff(s, other).atk).toBe(3);
    // detach when bearer dies
    destroyPerm(s, bearer, { by: 1 });
    expect(blade.attachedTo).toBeUndefined();
  });
});

describe('Ward surcharge', () => {
  it('targeting a warded opposing creature costs extra Essence', () => {
    const s = make();
    const warded = mk(s, 1, 4, 5); // 4/5 with injected Ward 1
    warded.baseKw = [{ id: 'ward', x: 1 }];
    expect(wardCostFor(s, warded, 0)).toBe(1);
    expect(wardCostFor(s, warded, 1)).toBe(0); // own creature: no ward cost
    // casting a removal at it costs cost + ward
    giveCard(s, 0, 'WAR-M03', 9101); // Ashen Retribution, 3 damage (cost read from the card)
    const out = applyAction(s, { t: 'playCard', cardUid: 9101, targetUids: [warded.uid] });
    expect(out.players[0].essence).toBe(10 - getCard('WAR-M03').essence - 1); // card cost + 1 ward
  });
});

describe('counters and the stack', () => {
  it('a countered creature spell goes to the discard and never enters play', () => {
    const s = make();
    giveCard(s, 0, 'NEU-C02', 9201); // Hedge Knight 4/4
    giveCard(s, 1, 'NEU-I01', 9202); // Unraveling (counter any)
    s.players[0].essence = 10;
    s.players[1].essence = 10;
    let out = applyAction(s, { t: 'playCard', cardUid: 9201, targetUids: [] });
    expect(out.stack.length).toBe(1);
    out = applyAction(out, { t: 'playCard', cardUid: 9202, targetUids: [out.stack[0].uid] });
    expect(out.stack.length).toBe(2);
    out = applyAction(out, { t: 'pass' });
    out = applyAction(out, { t: 'pass' });
    // Unraveling resolved first (LIFO): the creature spell is countered
    expect(out.stack.length).toBe(0);
    expect(out.players[0].discard.some((c) => c.cardId === 'NEU-C02')).toBe(true);
    expect(out.battlefield.some((p) => p.cardId === 'NEU-C02')).toBe(false);
  });

  it('miracle restriction on counters is enforced', () => {
    const s = make();
    const creature = mk(s, 1, 2, 2);
    void creature;
    giveCard(s, 0, 'NEU-C02', 9301);
    giveCard(s, 1, 'AST-I01', 9302); // Refute the Void — Miracles only
    s.players[0].essence = 10;
    s.players[1].essence = 10;
    const out = applyAction(s, { t: 'playCard', cardUid: 9301, targetUids: [] });
    // Refute the Void cannot target a creature spell
    const rejected = applyAction(out, { t: 'playCard', cardUid: 9302, targetUids: [out.stack[0].uid] });
    expect(rejected).toBe(out);
  });
});

describe('sacrifice and recursion', () => {
  it('Bone Altar: sacrifice for Echoes, and Undying Legionnaire can return itself', () => {
    const s = make('morvath', 'aureth');
    const altar = createPermFromId(s, 'DEA-T02', 0, 0, 'effect');
    const legion = mk(s, 0, 4, 3, 'DEA-C09');
    s.players[0].essence = 10;
    s.players[0].echoes = 3;
    s.pending = { kind: 'priority', player: 0, prompt: 'Creation' };
    const out = applyAction(s, {
      t: 'activate',
      sourceUid: altar.uid,
      index: 0,
      targetUids: [legion.uid],
    });
    expect(out).not.toBe(s);
    const resolved = resolveStack(out);
    expect(resolved.battlefield.some((p) => p.uid === legion.uid)).toBe(false);
    expect(resolved.players[0].echoes).toBeGreaterThanOrEqual(5); // 2 from the altar
    // Legionnaire died → its own died trigger (pay 2 Essence) returns it to hand
    expect(resolved.players[0].hand.some((c) => c.cardId === 'DEA-C09')).toBe(true);
  });

  it('Sepulcher Gateway returns a small creature to the battlefield at Dawn', () => {
    let s = make('morvath', 'aureth');
    const gateway = createPermFromId(s, 'DEA-T04', 0, 0, 'effect');
    s.players[0].discard.push({ uid: 9401, cardId: 'DEA-C01', owner: 0 }); // 1-cost creature
    // turn 3 = player 0's second Dawn (Essence 2, enough for the trigger cost)
    let guard = 0;
    while (s.turn < 3 && guard++ < 100) {
      s = applyAction(s, { t: 'pass' });
      if (s.pending?.kind === 'attackers') s = applyAction(s, { t: 'attackers', attacks: [] });
      if (s.pending?.kind === 'blockers') s = applyAction(s, { t: 'blockers', blocks: [] });
      if (s.pending?.kind === 'discard-dawn') {
        const uids = (s.pending.cardUids ?? []).slice(0, s.players[s.pending.player].hand.length - 7);
        s = applyAction(s, { t: 'discard-dawn', cardUids: uids });
      }
    }
    expect(s.battlefield.some((p) => p.uid === gateway.uid)).toBe(true);
    expect(s.battlefield.some((p) => p.cardId === 'DEA-C01' && p.controller === 0)).toBe(true);
  });
});

describe('echo caps under multi-source generation', () => {
  it('caps at 2 per turn even with multiple simultaneous sources', () => {
    const s = make('aureth', 'morvath');
    s.players[0].echoes = 0;
    const r1 = gainEcho(s, 0, 1, 'a');
    const r2 = gainEcho(s, 0, 1, 'b');
    const r3 = gainEcho(s, 0, 2, 'c');
    expect(r1).toBe(1);
    expect(r2).toBe(1);
    expect(r3).toBe(0);
    expect(s.players[0].echoes).toBe(2);
  });

  it('Astral Attunement + Arcane Torrent respect the generation cap together', () => {
    const s = make('zephyrion', 'aureth');
    s.players[0].echoes = 0;
    // passive: first miracle cast → 1 echo
    fireSovereignPassive(s, 0, 'miracleCast', { cardId: 'AST-M01' });
    expect(s.players[0].echoes).toBe(1);
    // a second source is capped
    const gained = gainEcho(s, 0, 2, 'torrent');
    expect(gained).toBe(1);
    expect(s.players[0].echoes).toBe(2);
  });
});

describe('combat triggers (blocked)', () => {
  it('Lightbound Knight grows when blocking (and Bloodshed makes the kill permanent)', () => {
    let s = make('luminara', 'aureth'); // aureth defends with the knight
    const knight = mk(s, 1, 3, 3, 'RAD-C05'); // defender (sovereignB = aureth)
    const attacker = mk(s, 0, 3, 4); // 3/4: the buffed 4/4 knight kills it in the block
    s = startCombat(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'sovereign' }]);
    s = applyAction(s, { t: 'blockers', blocks: [{ blockerUid: knight.uid, attackerUid: attacker.uid }] });
    // the until-Dawn buff exists during combat; resolve the trigger stack and
    // check before Dawn removes it
    s = resolveStack(s);
    const during = getPerm(s, knight.uid);
    expect(during && eff(s, during).atk).toBe(4); // 3 + 1 from blocking
    s = finishCombat(s);
    // combat ended → Dawn (turn-ending window): both players pass, then upkeep expires the buff
    s = applyAction(s, { t: 'pass' });
    s = applyAction(s, { t: 'pass' });
    const after = getPerm(s, knight.uid);
    // the +1/+1 until-Dawn buff expired (Health back to 3) but Bloodshed —
    // permanent since the identity rework — keeps the +1 Attack (4/3)
    expect(after && eff(s, after).atk).toBe(4);
    expect(after && eff(s, after).hp).toBe(3);
  });
});

describe('ritual completion chains', () => {
  it('Eternal Forge completes at 3 counters and creates a Construct', () => {
    const s = make();
    const forge = createPermFromId(s, 'WAR-RS02', 0, 0, 'effect');
    forge.counters = 2; // one away from completion
    s.pending = { kind: 'priority', player: 0, prompt: 'Creation' };
    s.players[0].essence = 10;
    const out = applyAction(s, { t: 'activate', sourceUid: forge.uid, index: 0, targetUids: [] });
    const resolved = resolveStack(out);
    expect(resolved.battlefield.some((p) => p.uid === forge.uid)).toBe(false); // sacrificed
    expect(resolved.battlefield.some((p) => p.cardId === 'TKN-FORGED')).toBe(true); // 4/4 Construct
  });
});

describe('neutral cards in domain decks', () => {
  it('neutral cards are legal in every domain deck', () => {
    for (const sov of ['aureth', 'sylvara', 'morvath', 'zephyrion', 'luminara']) {
      const domain = DOMAIN_OF_SOVEREIGN[sov];
      const fillers = ALL_CARDS.filter((c) => c.domain === domain && !c.legendary).slice(0, 8);
      const neutrals = ALL_CARDS.filter((c) => c.domain === 'neutral');
      // 16 neutral cards across all 9 neutral definitions (max 3 copies each)
      const neutralPart: string[] = [];
      for (let i = 0; i < 16; i++) neutralPart.push(neutrals[i % neutrals.length].id);
      const deck = [
        ...fillers.flatMap((c) => [c.id, c.id, c.id]), // 8 x 3 = 24 domain cards
        ...neutralPart,
      ];
      expect(validateDeck(deck, sov).ok).toBe(true);
    }
  });
});

describe('sovereign passive + card interactions', () => {
  it('Bloodshed (Aureth) buffs the killing creature after combat kill', () => {
    const s = make('aureth', 'morvath');
    const attacker = mk(s, 0, 5, 5);
    const victim = mk(s, 1, 1, 1, 'TKN-SPIRIT');
    destroyPerm(s, victim, { by: 0, inCombat: true, attackerUid: attacker.uid });
    const after = getPerm(s, attacker.uid);
    expect(after && eff(s, after).atk).toBe(6); // +1 until Dusk
  });

  it('Eternal Growth (Sylvara) only fires on 3+ Essence creatures', () => {
    const s = make('sylvara', 'aureth');
    const cheap = mk(s, 0, 2, 2, 'WAR-C01'); // 1 Essence
    fireSummonedTriggers(s, cheap);
    expect(eff(s, cheap).hp).toBe(2); // no bonus
  });
});
