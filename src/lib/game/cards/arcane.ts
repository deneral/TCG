import type { CardDef, Effect } from '../types';
import { cardFactory, K, T, countdown } from './util';

// ============================================================
// THE ARCANE ASSEMBLY — 40 cards (The Five Realms core set)
// Identity: knowledge. Card draw, filtering, counterInterventions,
// bounce, Ward, temporary Essence, Intervention synergies,
// flying and evasive creatures.
// Forbidden: direct damage, unrestricted creature destruction,
// healing, graveyard recursion, sacrifice synergies.
// 20 creatures / 4 temples / 13 interventions / 3 rites.
// ============================================================

const { C, T: TP, S, R } = cardFactory('arcane');

const loot: Effect[] = [
  { t: 'draw', n: 1, who: 'self' },
  { t: 'discardChoice', n: 1, who: 'self' },
];

export const ARCANE_CARDS: CardDef[] = [
  // ---------- Creatures (20) ----------
  C('ARC-C001', 'Starlit Acolyte', 1, 1, 2, 'uncommon', 'Whenever you cast an Intervention, this creature gets +1/+1 permanently.', {
    subtypes: ['Mortal', 'Wizard'],
    triggers: [{ event: 'interventionCast', effects: [{ t: 'buff', atk: 1, hp: 1, target: T.self(), dur: 'perm' }], text: 'Whenever you cast an Intervention, this creature gets +1/+1 permanently.' }],
  }),
  C('ARC-C002', 'Mistbound Adept', 1, 1, 2, 'common', 'When summoned, draw a card, then discard a card.', {
    subtypes: ['Mortal', 'Wizard'],
    triggers: [{ event: 'summoned', effects: [...loot], text: 'When summoned, draw a card, then discard a card.' }],
  }),
  C('ARC-C003', 'Crystalwing Familiar', 2, 2, 1, 'common', 'Flying.', { subtypes: ['Spirit'], kw: [K.flying()] }),
  C('ARC-C004', 'Astral Familiar', 2, 2, 2, 'common', 'When summoned, gain 1 temporary Essence.', {
    subtypes: ['Spirit'],
    triggers: [{ event: 'summoned', effects: [{ t: 'essence', n: 1, temp: true }], text: 'When summoned, gain 1 temporary Essence.' }],
  }),
  C('ARC-C005', 'Runic Scholar', 2, 1, 3, 'common', 'When summoned, draw a card.', {
    subtypes: ['Mortal', 'Wizard'],
    triggers: [{ event: 'summoned', effects: [{ t: 'draw', n: 1, who: 'self' }], text: 'When summoned, draw a card.' }],
  }),
  C('ARC-C006', 'Void Scribe', 2, 2, 3, 'uncommon', 'When summoned, draw a card, then discard a card.', {
    subtypes: ['Mortal', 'Wizard'],
    triggers: [{ event: 'summoned', effects: [...loot], text: 'When summoned, draw a card, then discard a card.' }],
  }),
  C('ARC-C007', 'Riftwalker', 3, 2, 3, 'uncommon', 'When summoned, gain 1 temporary Essence. Once per turn, when you cast an Intervention, gain 1 temporary Essence.', {
    subtypes: ['Mortal', 'Wizard'],
    triggers: [
      { event: 'summoned', effects: [{ t: 'essence', n: 1, temp: true }], text: 'When summoned, gain 1 temporary Essence.' },
      { event: 'interventionCast', oncePerTurn: true, effects: [{ t: 'essence', n: 1, temp: true }], text: 'Once per turn, when you cast an Intervention, gain 1 temporary Essence.' },
    ],
  }),
  C('ARC-C008', 'Fatespinner', 3, 2, 3, 'uncommon', 'When summoned, draw a card. At your Dawn, gain 1 temporary Essence.', {
    subtypes: ['Spirit'],
    triggers: [
      { event: 'summoned', effects: [{ t: 'draw', n: 1, who: 'self' }], text: 'When summoned, draw a card.' },
      { event: 'dawn', effects: [{ t: 'essence', n: 1, temp: true }], text: 'At your Dawn, gain 1 temporary Essence.' },
    ],
  }),
  C('ARC-C009', 'Runebound Sentinel', 3, 2, 5, 'uncommon', 'Guard. When this creature blocks, it gains Ward 1 until Dusk. Once per turn.', {
    subtypes: ['Construct'],
    kw: [K.guard()],
    triggers: [{ event: 'blocked', oncePerTurn: true, effects: [{ t: 'grantKw', kw: [K.ward(1)], target: T.self(), dur: 'dusk' }], text: 'When this creature blocks, it gains Ward 1 until Dusk. Once per turn.' }],
  }),
  C('ARC-C010', 'Aether Guardian', 4, 2, 5, 'uncommon', 'Guard, Ward 1.', { subtypes: ['Construct'], kw: [K.guard(), K.ward(1)] }),
  C('ARC-C011', 'Astral Seeker', 4, 3, 3, 'uncommon', 'Flying. When summoned, draw a card, then discard a card.', {
    subtypes: ['Spirit'],
    kw: [K.flying()],
    triggers: [{ event: 'summoned', effects: [...loot], text: 'When summoned, draw a card, then discard a card.' }],
  }),
  C('ARC-C012', 'Nebula Weaver', 4, 4, 4, 'common', 'Flying.', { subtypes: ['Spirit'], kw: [K.flying()] }),
  C('ARC-C013', 'Spellweaver Adept', 5, 3, 4, 'rare', 'Once per turn, when you cast an Intervention, draw a card, then discard a card.', {
    subtypes: ['Mortal', 'Wizard'],
    triggers: [{ event: 'interventionCast', oncePerTurn: true, effects: [...loot], text: 'Once per turn, when you cast an Intervention, draw a card, then discard a card.' }],
  }),
  C('ARC-C014', 'Celestial Watcher', 6, 6, 6, 'uncommon', 'Flying. Vigilance.', { subtypes: ['Spirit', 'Titan'], kw: [K.flying(), K.vigilance()] }),
  C('ARC-C015', 'Aetherbound Leviathan', 6, 6, 7, 'uncommon', 'Ward 2.', { subtypes: ['Construct', 'Titan'], kw: [K.ward(2)] }),
  C('ARC-C016', 'Moonlit Sphinx', 6, 4, 5, 'common', 'Flying.', { subtypes: ['Beast', 'Titan'], kw: [K.flying()] }),
  C('ARC-C017', 'Templar of the Infinite Archive', 7, 4, 6, 'rare', 'At your Dawn, draw a card.', {
    subtypes: ['Mortal', 'Knight', 'Champion'],
    triggers: [{ event: 'dawn', effects: [{ t: 'draw', n: 1, who: 'self' }], text: 'At your Dawn, draw a card.' }],
  }),
  C('ARC-C018', 'Starweaver Matriarch', 7, 6, 7, 'rare', 'When summoned, draw a card and gain 1 temporary Essence.', {
    subtypes: ['Spirit'],
    triggers: [{ event: 'summoned', effects: [{ t: 'draw', n: 1, who: 'self' }, { t: 'essence', n: 1, temp: true }], text: 'When summoned, draw a card and gain 1 temporary Essence.' }],
  }),
  C('ARC-C019', 'Archon of the Endless Sky', 8, 5, 7, 'rare', 'Flying, Ward 2.', { subtypes: ['Spirit', 'Titan'], kw: [K.flying(), K.ward(2)] }),
  C('ARC-C020', 'Echo of Eternity', 8, 7, 7, 'rare', 'Flying. At your Dawn, draw a card. Astral Insight — 3 Essence, once per turn: draw a card.', {
    subtypes: ['Spirit', 'Avatar', 'Champion'],
    legendary: true,
    kw: [K.flying()],
    triggers: [{ event: 'dawn', effects: [{ t: 'draw', n: 1, who: 'self' }], text: 'At your Dawn, draw a card.' }],
    activated: [{
      name: 'Astral Insight',
      essence: 3,
      oncePerTurn: true,
      timing: 'any',
      effects: [{ t: 'draw', n: 1, who: 'self' }],
      text: '3 Essence, once per turn: draw a card.',
    }],
  }),

  // ---------- Temples (4) ----------
  TP('ARC-T001', 'Tower of Whispers', 3, 'uncommon', 'Once per turn, pay 1 Essence: draw a card, then discard a card.', {
    subtypes: ['Tower'],
    activated: [{
      name: 'Whispered Counsel',
      essence: 1,
      oncePerTurn: true,
      timing: 'any',
      effects: [...loot],
      text: 'Once per turn, pay 1 Essence: draw a card, then discard a card.',
    }],
  }),
  TP('ARC-T002', 'Conclave Spire', 3, 'rare', 'Once per turn, when you cast an Intervention, you may pay 1 Essence to draw a card.', {
    subtypes: ['Tower'],
    triggers: [{
      event: 'interventionCast',
      oncePerTurn: true,
      costEssence: 1,
      effects: [{ t: 'draw', n: 1, who: 'self' }],
      text: 'Once per turn, when you cast an Intervention, you may pay 1 Essence to draw a card.',
    }],
  }),
  TP('ARC-T003', 'Stellar Nexus', 4, 'rare', 'Your creatures have Ward 1.', {
    subtypes: ['Tower'],
    static: { grantKw: [K.ward(1)], text: 'Your creatures have Ward 1.' },
  }),
  TP('ARC-T004', 'Grand Astral Library', 5, 'rare', 'Once per turn, when you cast an Intervention, draw a card.', {
    subtypes: ['Library'],
    triggers: [{
      event: 'interventionCast',
      oncePerTurn: true,
      effects: [{ t: 'draw', n: 1, who: 'self' }],
      text: 'Once per turn, when you cast an Intervention, draw a card.',
    }],
  }),

  // ---------- Interventions (13) ----------
  S('ARC-S001', 'Glimpse Beyond', 1, 'uncommon', 'Draw two cards, then discard a card.', {
    effects: [
      { t: 'draw', n: 2, who: 'self' },
      { t: 'discardChoice', n: 1, who: 'self' },
    ],
  }),
  S('ARC-S002', 'Refute the Void', 2, 'common', 'Counter target Intervention.', {
    effects: [{ t: 'counter' }],
  }),
  S('ARC-S003', 'Mirror Step', 2, 'common', 'Return target creature to its owner\u2019s hand.', {
    effects: [{ t: 'bounce', target: T.anyCreature() }],
  }),
  S('ARC-S004', 'Surge of Insight', 2, 'common', 'Draw a card and gain 1 temporary Essence.', {
    effects: [
      { t: 'draw', n: 1, who: 'self' },
      { t: 'essence', n: 1, temp: true },
    ],
  }),
  S('ARC-S005', 'Temporal Rift', 2, 'uncommon', 'Return target attacking or blocking creature to its owner\u2019s hand.', {
    effects: [{ t: 'bounce', target: T.attackingOrBlocking() }],
  }),
  S('ARC-S006', 'Phase Shield', 2, 'uncommon', 'Target creature gains Ward 1 until Dusk.', {
    effects: [{ t: 'grantKw', kw: [K.ward(1)], target: T.anyCreature(), dur: 'dusk' }],
  }),
  S('ARC-S007', 'Void Catalogue', 2, 'uncommon', 'Exile up to 2 creature cards from the opposing player\u2019s Graveyard.', {
    effects: [{ t: 'exileGraveyard', n: 2, who: 'opp' }],
  }),
  S('ARC-S008', 'Arcane Reversal', 3, 'uncommon', 'Counter target Intervention. Draw a card.', {
    effects: [
      { t: 'counter' },
      { t: 'draw', n: 1, who: 'self' },
    ],
  }),
  S('ARC-S009', 'Temporal Snare', 3, 'uncommon', 'Exhaust target creature. It does not ready during its controller\u2019s next Dawn.', {
    effects: [{ t: 'exhaust', target: T.anyCreature() }],
  }),
  S('ARC-S010', 'Celestial Wisdom', 5, 'uncommon', 'Draw 3 cards.', {
    effects: [{ t: 'draw', n: 3, who: 'self' }],
  }),
  S('ARC-S011', 'Conclave Decree', 4, 'rare', 'Counter target Intervention. Gain 2 temporary Essence.', {
    effects: [
      { t: 'counter' },
      { t: 'essence', n: 2, temp: true },
    ],
  }),
  S('ARC-S012', 'Dispel the Unseen', 4, 'rare', 'Counter target Intervention. Draw two cards.', {
    effects: [
      { t: 'counter' },
      { t: 'draw', n: 2, who: 'self' },
    ],
  }),
  S('ARC-S013', 'Thought Spiral', 4, 'rare', 'Draw three cards, then discard a card. Gain 2 temporary Essence.', {
    effects: [
      { t: 'draw', n: 3, who: 'self' },
      { t: 'discardChoice', n: 1, who: 'self' },
      { t: 'essence', n: 2, temp: true },
    ],
  }),

  // ---------- Rites (3) ----------
  R('ARC-R001', 'Stellar Convergence', 3, 'rare', 'Dawn countdown 2. When the last counter is removed, draw a card and gain 2 temporary Essence.', {
    subtypes: ['Ceremony'],
    rite: countdown('dawn', 2, [{ t: 'draw', n: 1, who: 'self' }, { t: 'essence', n: 2, temp: true }], 'draw a card and gain 2 temporary Essence'),
  }),
  R('ARC-R002', 'Archive of Ages', 3, 'rare', 'Dawn countdown 2. When the last counter is removed, draw three cards.', {
    subtypes: ['Ceremony'],
    rite: countdown('dawn', 2, [{ t: 'draw', n: 3, who: 'self' }], 'draw three cards'),
  }),
  R('ARC-R003', 'The Frozen Moment', 6, 'rare', 'Dusk countdown 2. When the last counter is removed, return up to two creatures to their owners\u2019 hands.', {
    subtypes: ['Ceremony'],
    rite: countdown('dusk', 2, [{ t: 'bounce', target: T.strongestOpp(), n: 2 }], 'return up to two creatures to their owners\u2019 hands'),
  }),
];
