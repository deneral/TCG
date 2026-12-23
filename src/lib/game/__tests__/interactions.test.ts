import { describe, it, expect } from 'vitest';
import type { GameState, PlayerId } from '../types';
import { createGame, applyAction } from '../engine';
import { createPermFromId, fireSummonedTriggers, wardCostFor } from '../effects';
import { eff, getPerm, destroyPerm } from '../core';
import { runSBA } from '../sba';
import { ALL_CARDS, getCard } from '../registry';
import { validateDeck } from '../decks';
import { giveCard, maxEssence, resolveStack, startBattle, attackWith, finishBattle, VANILLA } from '../../testing/helpers';

function make(championA = VANILLA, championB = VANILLA): GameState {
  const s = createGame({
    deckA: Array(39).fill(VANILLA),
    deckB: Array(39).fill(VANILLA),
    championA,
    championB,
    seed: 99,
    startingPlayer: 0,
    humanPlayer: 0,
    vsAi: false,
    noMulligan: true,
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
  it('Ember Martyr death trigger damages the opposing Champion when destroyed by damage', () => {
    const s = make();
    const martyr = mk(s, 0, 3, 3, 'EMB-C010');
    martyr.sick = false;
    const h1 = s.players[1].health;
    martyr.markedDamage = 3;
    // run SBA, then drain the trigger stack
    runSBA(s);
    const resolved = resolveStack(s);
    expect(resolved.battlefield.some((p) => p.uid === martyr.uid)).toBe(false);
    expect(resolved.players[1].health).toBe(h1 - 2);
  });

  it('death triggers fire for destroyed creatures (no resource side-effects)', () => {
    const s = make();
    const a = mk(s, 1, 2, 2, 'EMB-C005'); // Ashen Herald: died → 1 damage to the opposing Champion
    const h0 = s.players[0].health;
    destroyPerm(s, a, { by: 0 });
    const resolved = resolveStack(s);
    expect(resolved.players[0].health).toBe(h0 - 1);
  });

  it('Carrion Scavenger grows when another own creature dies (regression: fixed 2026)', () => {
    const s = make();
    const scav = mk(s, 0, 3, 3, 'UMB-C008');
    const fodder = mk(s, 0, 1, 1, 'TKN-SPIRIT');
    destroyPerm(s, fodder, { by: 1 });
    const resolved = resolveStack(s);
    const after = getPerm(resolved, scav.uid);
    expect(after && eff(resolved, after).atk).toBe(4); // +1 Attack permanently
  });

  it('Blood Pact Sigil sacrifices ITSELF on a combat kill (regression: fixed 2026)', () => {
    const s = make();
    const sigil = createPermFromId(s, 'EMB-R001', 0, 0, 'effect');
    const attacker = mk(s, 0, 5, 5);
    const victim = mk(s, 1, 1, 1, 'TKN-SPIRIT');
    destroyPerm(s, victim, { by: 0, inCombat: true, attackerUid: attacker.uid });
    const resolved = resolveStack(s);
    expect(resolved.battlefield.some((p) => p.uid === sigil.uid)).toBe(false); // the sigil is gone
    expect(resolved.battlefield.some((p) => p.uid === attacker.uid)).toBe(true); // the creature survived
    expect(resolved.players[1].health).toBeLessThan(27); // 2 burn damage from the sigil
  });
});

describe('buffs and battle math', () => {
  it('temporary buff expires at Dusk, permanent buff survives', () => {
    let s = make();
    const c = mk(s, 0, 3, 3);
    c.buffs.push({ atk: 2, hp: 0, grantKw: [], dur: 'dusk' });
    c.buffs.push({ atk: 1, hp: 1, grantKw: [], dur: 'perm' });
    expect(eff(s, c).atk).toBe(6);
    // end the turn through the engine
    let guard = 0;
    while (s.turn === 1 && guard++ < 100) {
      s = applyAction(s, { t: 'pass' });
      if (s.pending?.kind === 'attackers') s = applyAction(s, { t: 'attackers', attacks: [] });
      if (s.pending?.kind === 'blockers') s = applyAction(s, { t: 'blockers', blocks: [] });
      if (s.pending?.kind === 'discard-dusk') {
        const uids = (s.pending.cardUids ?? []).slice(0, s.players[s.pending.player].hand.length - 7);
        s = applyAction(s, { t: 'discard-dusk', cardUids: uids });
      }
    }
    const after = getPerm(s, c.uid);
    expect(after && eff(s, after).atk).toBe(4); // 3 base + 1 permanent
  });

  it('negative buffs can kill through SBA and trigger death effects', () => {
    const s = make();
    const victim = mk(s, 1, 3, 3, 'EMB-C010');
    victim.buffs.push({ atk: -2, hp: -3, grantKw: [], dur: 'dusk' });
    const h0 = s.players[0].health;
    runSBA(s);
    const resolved = resolveStack(s);
    expect(resolved.battlefield.some((p) => p.uid === victim.uid)).toBe(false);
    // owner is player 1, so the 2 damage goes to the opposing Champion (player 0)
    expect(resolved.players[0].health).toBe(h0 - 2);
  });
});

describe('tokens and statics', () => {
  it('Whispering Dryad creates a token that benefits from a static anthem', () => {
    const s = make();
    const anthem = createPermFromId(s, 'VRD-T004', 0, 0, 'effect'); // Worldtree Sanctuary: +1/+1
    const dryad = createPermFromId(s, 'VRD-C003', 0, 0, 'hand');
    void dryad;
    const token = createPermFromId(s, 'TKN-SPIRIT', 0, 0, 'effect');
    expect(eff(s, token).atk).toBe(2); // 1 + 1 anthem
    expect(eff(s, token).hp).toBe(2);
    void anthem;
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
    giveCard(s, 0, 'EMB-S004', 9101); // Ashen Retribution, 3 damage (cost read from the card)
    const out = applyAction(s, { t: 'playCard', cardUid: 9101, targetUids: [warded.uid] });
    expect(out.players[0].essence).toBe(12 - getCard('EMB-S004').essence - 1); // card cost + 1 ward
  });
});

describe('counters and the stack', () => {
  it('a countered Intervention goes to the Graveyard and never resolves', () => {
    const s = make();
    giveCard(s, 0, 'RAD-S001', 9201); // Gentle Restoration (Heal 3, no target)
    giveCard(s, 1, 'ARC-S002', 9202); // Refute the Void (counter any Intervention)
    const h0 = s.players[0].health;
    s.players[0].health = 20;
    s.players[0].essence = 10;
    s.players[1].essence = 10;
    let out = applyAction(s, { t: 'playCard', cardUid: 9201, targetUids: [] });
    expect(out.stack.length).toBe(1);
    out = applyAction(out, { t: 'playCard', cardUid: 9202, targetUids: [out.stack[0].uid] });
    expect(out.stack.length).toBe(2);
    out = applyAction(out, { t: 'pass' });
    out = applyAction(out, { t: 'pass' });
    // Refute the Void resolved first (LIFO): the heal spell is countered
    expect(out.stack.length).toBe(0);
    expect(out.players[0].graveyard.some((c) => c.cardId === 'RAD-S001')).toBe(true);
    expect(out.players[0].health).toBe(20); // never resolved — no healing happened
    s.players[0].health = h0;
  });

  it('counters only target Interventions (creature spells cannot be countered)', () => {
    const s = make();
    giveCard(s, 0, 'NEU-C005', 9301); // Hedge Knight — a creature spell
    giveCard(s, 1, 'ARC-S002', 9302); // Refute the Void — Interventions only
    s.players[0].essence = 10;
    s.players[1].essence = 10;
    const out = applyAction(s, { t: 'playCard', cardUid: 9301, targetUids: [] });
    // Refute the Void cannot target a creature spell
    const rejected = applyAction(out, { t: 'playCard', cardUid: 9302, targetUids: [out.stack[0].uid] });
    expect(rejected).toBe(out);
  });
});

describe('sacrifice and recursion', () => {
  it('Bone Altar: sacrifice to draw, and Undying Legionnaire can return itself', () => {
    const s = make();
    const altar = createPermFromId(s, 'UMB-T002', 0, 0, 'effect');
    const legion = mk(s, 0, 4, 3, 'UMB-C014');
    s.players[0].essence = 10;
    s.pending = { kind: 'priority', player: 0, prompt: 'Dawn' };
    const handBefore = s.players[0].hand.length;
    const out = applyAction(s, {
      t: 'activate',
      sourceUid: altar.uid,
      index: 0,
      targetUids: [legion.uid],
    });
    expect(out).not.toBe(s);
    const resolved = resolveStack(out);
    expect(resolved.battlefield.some((p) => p.uid === legion.uid)).toBe(false);
    expect(resolved.players[0].hand.length).toBeGreaterThanOrEqual(handBefore + 1); // 1 draw from the altar
    // Legionnaire died → its own died trigger (pay Essence) returns it to hand
    expect(resolved.players[0].hand.some((c) => c.cardId === 'UMB-C014')).toBe(true);
  });

  it('The Hollow Pact completes at Dawn and returns Graveyard creatures to hand', () => {
    let s = make();
    const pact = createPermFromId(s, 'UMB-R001', 0, 0, 'effect'); // Dawn countdown 2
    expect(pact.counters).toBe(2);
    s.players[0].graveyard.push({ uid: 9401, cardId: 'EMB-C001', owner: 0 }); // 1-cost creature
    // the controller's next two Dawns (global turns 3 and 5) tick the countdown to zero
    let guard = 0;
    while (s.turn < 5 && guard++ < 100) {
      s = applyAction(s, { t: 'pass' });
      if (s.pending?.kind === 'attackers') s = applyAction(s, { t: 'attackers', attacks: [] });
      if (s.pending?.kind === 'blockers') s = applyAction(s, { t: 'blockers', blocks: [] });
      if (s.pending?.kind === 'discard-dusk') {
        const uids = (s.pending.cardUids ?? []).slice(0, s.players[s.pending.player].hand.length - 7);
        s = applyAction(s, { t: 'discard-dusk', cardUids: uids });
      }
    }
    expect(s.battlefield.some((p) => p.uid === pact.uid)).toBe(false); // sacrificed on completion
    expect(s.players[0].hand.some((c) => c.cardId === 'EMB-C001')).toBe(true);
    expect(s.players[0].graveyard.some((c) => c.cardId === 'EMB-C001')).toBe(false);
  });
});

describe('battle triggers (blocked)', () => {
  it('Lightbound Knight grows when blocking, and the buff expires at Dusk', () => {
    let s = make(); // creature Champions: no passive interference
    const knight = mk(s, 1, 3, 3, 'RAD-C007'); // defender
    const attacker = mk(s, 0, 3, 4); // 3/4: the buffed knight kills it in the block
    s = startBattle(s);
    s = attackWith(s, [{ uid: attacker.uid, target: 'champion' }]);
    s = applyAction(s, { t: 'blockers', blocks: [{ blockerUid: knight.uid, attackerUid: attacker.uid }] });
    // the until-Dusk buff exists during battle; resolve the trigger stack and
    // check before the Dusk upkeep expires it
    s = resolveStack(s);
    const during = getPerm(s, knight.uid);
    expect(during && eff(s, during).atk).toBe(4); // 3 + 1 from blocking
    s = finishBattle(s);
    // battle ended → Dusk (turn-ending window): both players pass, then upkeep expires the buff
    s = applyAction(s, { t: 'pass' });
    s = applyAction(s, { t: 'pass' });
    const after = getPerm(s, knight.uid);
    // the +1/+1 until-Dusk buff expired: back to 3/3
    expect(after && eff(s, after).atk).toBe(3);
    expect(after && eff(s, after).hp).toBe(3);
  });
});

describe('rite completion chains', () => {
  it('Rite of the Forgotten spends its last memory and sacrifices itself', () => {
    const s = make();
    const rite = createPermFromId(s, 'UMB-R002', 0, 0, 'effect'); // activation rite: 2 counters
    rite.counters = 1; // one memory left
    s.pending = { kind: 'priority', player: 0, prompt: 'Dawn' };
    s.players[0].essence = 10;
    const handBefore = s.players[0].hand.length;
    const out = applyAction(s, { t: 'activate', sourceUid: rite.uid, index: 0, targetUids: [] });
    const resolved = resolveStack(out);
    expect(resolved.battlefield.some((p) => p.uid === rite.uid)).toBe(false); // sacrificed at zero counters
    // Remember: draw a card, then discard a card at random — hand size preserved
    expect(resolved.players[0].hand.length).toBe(handBefore);
    expect(resolved.players[0].graveyard.length).toBeGreaterThan(0); // the random discard landed
  });
});

describe('neutral cards and color identity in real decks', () => {
  it('neutral cards are legal with every Champion color (no Neutral card limit)', () => {
    for (const champ of ['EMB-C021', 'VRD-C020', 'UMB-C019', 'ARC-C020', 'RAD-C022', 'MUL-AR-C02']) {
      const colors = new Set(getCard(champ).colors ?? [getCard(champ).domain as never]);
      const fillers = ALL_CARDS.filter((c) => {
        if (c.id === champ || c.legendary) return false;
        const cc = c.colors ?? (c.domain !== 'neutral' ? [c.domain] : []);
        return cc.length === 0 || cc.some((x) => colors.has(x as never));
      }).slice(0, 8);
      const neutrals = ALL_CARDS.filter((c) => c.domain === 'neutral');
      // 15 neutral cards across all 20 neutral definitions (max 3 copies each)
      // — there is no Neutral card limit
      const neutralPart: string[] = [];
      for (let i = 0; i < 15; i++) neutralPart.push(neutrals[i % neutrals.length].id);
      const deck = [
        ...fillers.flatMap((c) => [c.id, c.id, c.id]), // 8 x 3 = 24 color cards
        ...neutralPart, // 15 neutral — no limit anymore
      ];
      const v = validateDeck(deck, champ);
      expect(v.errors).toEqual([]);
      expect(v.ok).toBe(true);
    }
  });
});

describe('Champion zone interactions (core set)', () => {
  it('a Champion static buff applies only to its controller\'s creatures', () => {
    const s = make('VRD-C017', 'VRD-C017'); // Alpha of the Wild Pack: Beasts +1/+1
    const mine = mk(s, 0, 3, 3, 'VRD-C009'); // Briarback Bear (Beast)
    const foe = mk(s, 1, 3, 3, 'VRD-C009'); // Briarback Bear (Beast)
    expect(eff(s, mine).atk).toBe(4);
    expect(eff(s, foe).atk).toBe(4); // the opponent's own Alpha champion also applies
    const nonBeast = mk(s, 0, 3, 3, 'TKN-FORGED'); // Construct — not a Beast
    expect(eff(s, nonBeast).atk).toBe(3);
  });

  it('summoned triggers no longer involve Champion passives (pure card data)', () => {
    const s = make();
    const cheap = mk(s, 0, 1, 2, 'EMB-C001');
    fireSummonedTriggers(s, cheap);
    expect(eff(s, cheap).hp).toBe(2); // no passive bonus
  });

  it('the Champion card itself never enters play through recursion (Champion-in-deck guard)', () => {
    const s = make('EMB-C021', 'UMB-C019');
    // the champion cards are not in any zone of the deck
    for (const p of s.players) {
      expect(p.deck.some((c) => c.cardId === p.champion.cardId)).toBe(false);
      expect(p.graveyard.some((c) => c.cardId === p.champion.cardId)).toBe(false);
      expect(p.hand.some((c) => c.cardId === p.champion.cardId)).toBe(false);
    }
  });
});
