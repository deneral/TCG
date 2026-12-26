import type { CardDef, ColorId, DomainId, Effect } from '../types';
import { cardFactory, K, T, countdown } from './util';

// ============================================================
// MULTICOLOR — 80 cards, exactly eight per two-domain pair
// (The Five Realms core set). No three-color cards.
//
// Multicolor cards combine the mechanics of their two declared
// domains (and preserve both domains' weaknesses where
// appropriate). They reward two-domain deckbuilding without
// being strictly superior mono-domain alternatives.
// Pairs: EV, EU, EA, ER, VU, VA, VR, UA, UR, AR.
// ============================================================

const spirit: Effect = { t: 'token', n: 1, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' };

function pair(c1: DomainId, c2: DomainId): ColorId[] {
  return [c1 as ColorId, c2 as ColorId];
}

const ev = cardFactory('ember');
const eu = cardFactory('ember');
const ea = cardFactory('ember');
const er = cardFactory('ember');
const vu = cardFactory('verdant');
const va = cardFactory('verdant');
const vr = cardFactory('verdant');
const ua = cardFactory('umbral');
const ur = cardFactory('umbral');
const ar = cardFactory('arcane');

const EV = pair('ember', 'verdant');
const EU = pair('ember', 'umbral');
const EA = pair('ember', 'arcane');
const ER = pair('ember', 'radiant');
const VU = pair('verdant', 'umbral');
const VA = pair('verdant', 'arcane');
const VR = pair('verdant', 'radiant');
const UA = pair('umbral', 'arcane');
const UR = pair('umbral', 'radiant');
const AR = pair('arcane', 'radiant');

export const MULTICOLOR_CARDS: CardDef[] = [
  // ============================ EMBER / VERDANT ============================
  ev.C('MUL-EV-C01', 'Kaelis, Emberroot Warleader', 6, 6, 6, 'rare', 'Trample. Warleader\u2019s Banner — 2 Essence, once per turn: your Beasts get +1/+1 until Dusk.', {
    subtypes: ['Mortal', 'Champion'], colors: EV, legendary: true, kw: [K.trample()],
    activated: [{ name: 'Warleader\u2019s Banner', essence: 2, oncePerTurn: true, timing: 'dawn', effects: [{ t: 'buffOwn', atk: 1, hp: 1, dur: 'dusk', subtypes: ['Beast'] }], text: '2 Essence, once per turn: your Beasts get +1/+1 until Dusk.' }],
  }),
  ev.C('MUL-EV-C02', 'Wildfire Marauder', 4, 4, 3, 'uncommon', 'Haste. When summoned, create a 1/1 Beast.', {
    subtypes: ['Mortal', 'Soldier'], colors: EV, kw: [K.haste()],
    triggers: [{ event: 'summoned', effects: [{ t: 'token', n: 1, atk: 1, hp: 1, subtypes: ['Beast'], name: 'Beast', token: 'TKN-BEASTCUB' }], text: 'When summoned, create a 1/1 Beast.' }],
  }),
  ev.C('MUL-EV-C03', 'Brushfire Elk', 3, 3, 3, 'common', 'Trample.', { subtypes: ['Beast'], colors: EV, kw: [K.trample()] }),
  ev.T('MUL-EV-T01', 'The Burnt Grove', 4, 'rare', 'Once per turn, when you summon a creature with Haste, deal 1 damage to the opposing Champion.', {
    subtypes: ['Grove'], colors: EV,
    triggers: [{ event: 'allySummoned', oncePerTurn: true, cond: 'summonedHasHaste', effects: [{ t: 'damageChampion', n: 1, who: 'opp' }], text: 'Once per turn, when you summon a creature with Haste, deal 1 damage to the opposing Champion.' }],
  }),
  ev.S('MUL-EV-S01', 'Burning Thicket', 3, 'uncommon', 'Your attacking creatures get +1 Attack until Dusk. (Cast only if you control three or more creatures.)', {
    colors: EV, castCond: 'control3Creatures',
    effects: [{ t: 'buffAttackers', atk: 1, dur: 'dusk' }],
  }),
  ev.S('MUL-EV-S02', 'Wildfire Hunt', 2, 'common', 'Target creature gets +1/+1 and Trample until Dusk.', {
    colors: EV,
    effects: [
      { t: 'buff', atk: 1, hp: 1, target: T.anyCreature(), dur: 'dusk' },
      { t: 'grantKw', kw: [K.trample()], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  ev.S('MUL-EV-S03', 'Cinderseed Rite', 3, 'uncommon', 'Create two 1/1 Beasts with Haste.', {
    colors: EV,
    effects: [{ t: 'token', n: 2, atk: 1, hp: 1, subtypes: ['Beast'], kw: [K.haste()], name: 'Beast', token: 'TKN-BEASTCUB' }],
  }),
  ev.R('MUL-EV-R01', 'Rite of the Flaming Stampede', 5, 'rare', 'Dawn countdown 2. When the last counter is removed, create three 2/2 Beasts with Haste.', {
    subtypes: ['Ceremony'], colors: EV,
    rite: countdown('dawn', 2, [{ t: 'token', n: 3, atk: 2, hp: 2, subtypes: ['Beast'], kw: [K.haste()], name: 'Beast', token: 'TKN-AMBUSH' }], 'create three 2/2 Beasts with Haste'),
  }),

  // ============================ EMBER / UMBRAL ============================
  eu.C('MUL-EU-C01', 'Morrigane, the Ashen Toll', 5, 4, 4, 'rare', 'Ashen Tithe — 2 Essence: sacrifice a creature you control and deal 3 damage to the opposing Champion.', {
    subtypes: ['Undead', 'Avatar', 'Champion'], colors: EU, legendary: true,
    activated: [{ name: 'Ashen Tithe', essence: 2, timing: 'dawn', target: T.ownCreature(), effects: [{ t: 'sacrifice', target: T.chosen() }, { t: 'damageChampion', n: 3, who: 'opp' }], text: '2 Essence: sacrifice a creature you control and deal 3 damage to the opposing Champion.' }],
  }),
  eu.C('MUL-EU-C02', 'Cinder Ghoul', 2, 2, 1, 'common', 'Haste. When this creature is destroyed, deal 1 damage to the opposing Champion.', {
    subtypes: ['Undead'], colors: EU, kw: [K.haste()],
    triggers: [{ event: 'died', effects: [{ t: 'damageChampion', n: 1, who: 'opp' }], text: 'When this creature is destroyed, deal 1 damage to the opposing Champion.' }],
  }),
  eu.C('MUL-EU-C03', 'Pyre of the Fallen', 3, 3, 2, 'uncommon', 'When another creature you control dies, deal 1 damage to the opposing Champion. Once per turn.', {
    subtypes: ['Undead', 'Construct'], colors: EU,
    triggers: [{ event: 'allyDied', oncePerTurn: true, effects: [{ t: 'damageChampion', n: 1, who: 'opp' }], text: 'When another creature you control dies, deal 1 damage to the opposing Champion. Once per turn.' }],
  }),
  eu.T('MUL-EU-T01', 'Mausoleum of Embers', 4, 'rare', 'Once per turn, when your creature dies, you may pay 1 Essence to deal 2 damage to the opposing Champion.', {
    subtypes: ['Necropolis'], colors: EU,
    triggers: [{ event: 'allyDied', oncePerTurn: true, costEssence: 1, effects: [{ t: 'damageChampion', n: 2, who: 'opp' }], text: 'Once per turn, when your creature dies, you may pay 1 Essence to deal 2 damage to the opposing Champion.' }],
  }),
  eu.S('MUL-EU-S01', 'Bloodbrand', 3, 'uncommon', 'Target creature gets +2 Attack until Dusk. When that creature dies this turn, deal 2 damage to the opposing Champion.', {
    colors: EU,
    effects: [
      { t: 'buff', atk: 2, target: T.anyCreature(), dur: 'dusk' },
      { t: 'deathMark', n: 2, target: T.anyCreature() },
    ],
  }),
  eu.S('MUL-EU-S02', 'Ashen Sacrament', 2, 'uncommon', 'Sacrifice a creature you control: heal 2 and deal 2 damage to the opposing Champion.', {
    colors: EU,
    effects: [
      { t: 'sacrifice', target: T.ownCreature() },
      { t: 'heal', n: 2, who: 'self' },
      { t: 'damageChampion', n: 2, who: 'opp' },
    ],
  }),
  eu.S('MUL-EU-S03', 'Deathspark', 2, 'common', 'Deal 2 damage to target creature and 1 damage to the opposing Champion.', {
    colors: EU,
    effects: [
      { t: 'damage', n: 2, target: T.anyCreature() },
      { t: 'damageChampion', n: 1, who: 'opp' },
    ],
  }),
  eu.R('MUL-EU-R01', 'Rite of the Burning Dead', 4, 'rare', 'Dusk countdown 2. When the last counter is removed, return a creature costing 2 or less Essence from your Graveyard to the battlefield and deal 2 damage to the opposing Champion.', {
    subtypes: ['Ceremony'], colors: EU,
    rite: countdown('dusk', 2, [{ t: 'returnFromGraveyard', to: 'battlefield', maxEssence: 2, pick: 'auto-best' }, { t: 'damageChampion', n: 2, who: 'opp' }], 'return a creature to the battlefield and deal 2 damage to the opposing Champion'),
  }),

  // ============================ EMBER / ARCANE ============================
  ea.C('MUL-EA-C01', 'Vesperion, the Starlit Flame', 5, 4, 4, 'rare', 'Flying. Starfire — 2 Essence, once per turn: deal 1 damage to target creature or the opposing Champion.', {
    subtypes: ['Dragon', 'Avatar', 'Champion'], colors: EA, legendary: true, kw: [K.flying()],
    activated: [{ name: 'Starfire', essence: 2, oncePerTurn: true, timing: 'any', target: T.creatureOrChampion(), effects: [{ t: 'damage', n: 1, target: T.chosen() }], text: '2 Essence, once per turn: deal 1 damage to target creature or the opposing Champion.' }],
  }),
  ea.C('MUL-EA-C02', 'Ember Scholar', 2, 2, 2, 'common', 'When summoned, draw a card, then discard a card.', {
    subtypes: ['Mortal', 'Wizard'], colors: EA,
    triggers: [{ event: 'summoned', effects: [{ t: 'draw', n: 1, who: 'self' }, { t: 'discardChoice', n: 1, who: 'self' }], text: 'When summoned, draw a card, then discard a card.' }],
  }),
  ea.C('MUL-EA-C03', 'Runeflame Adept', 3, 2, 2, 'uncommon', 'Once per turn, when you cast an Intervention, deal 1 damage to the opposing Champion.', {
    subtypes: ['Mortal', 'Wizard'], colors: EA,
    triggers: [{ event: 'interventionCast', oncePerTurn: true, effects: [{ t: 'damageChampion', n: 1, who: 'opp' }], text: 'Once per turn, when you cast an Intervention, deal 1 damage to the opposing Champion.' }],
  }),
  ea.C('MUL-EA-C04', 'Spellscorch Wyvern', 4, 3, 3, 'uncommon', 'Flying. Whenever you cast an Intervention, this creature gets +1 Attack until Dusk.', {
    subtypes: ['Dragon'], colors: EA, kw: [K.flying()],
    triggers: [{ event: 'interventionCast', effects: [{ t: 'buff', atk: 1, target: T.self(), dur: 'dusk' }], text: 'Whenever you cast an Intervention, this creature gets +1 Attack until Dusk.' }],
  }),
  ea.S('MUL-EA-S01', 'Starforged Wand', 3, 'uncommon', 'Deal 1 damage to the opposing Champion. Draw a card, then discard a card.', {
    colors: EA,
    effects: [
      { t: 'damageChampion', n: 1, who: 'opp' },
      { t: 'draw', n: 1, who: 'self' },
      { t: 'discardChoice', n: 1, who: 'self' },
    ],
  }),
  ea.S('MUL-EA-S02', 'Cinder Sigil', 2, 'common', 'Deal 1 damage to target creature or Champion. Draw a card.', {
    colors: EA,
    effects: [
      { t: 'damage', n: 1, target: T.creatureOrChampion() },
      { t: 'draw', n: 1, who: 'self' },
    ],
  }),
  ea.S('MUL-EA-S03', 'Molten Rebuke', 3, 'uncommon', 'Counter target Intervention. Deal 2 damage to the opposing Champion.', {
    colors: EA,
    effects: [
      { t: 'counter' },
      { t: 'damageChampion', n: 2, who: 'opp' },
    ],
  }),
  ea.R('MUL-EA-R01', 'Runic Conflagration', 4, 'rare', 'Dawn countdown 2. When the last counter is removed, deal 3 damage to the opposing Champion and draw a card.', {
    subtypes: ['Ceremony'], colors: EA,
    rite: countdown('dawn', 2, [{ t: 'damageChampion', n: 3, who: 'opp' }, { t: 'draw', n: 1, who: 'self' }], 'deal 3 damage to the opposing Champion and draw a card'),
  }),

  // ============================ EMBER / RADIANT ============================
  er.C('MUL-ER-C01', 'Aurelian, the Dawning Flame', 6, 5, 6, 'rare', 'Flying. Solar Blessing — 2 Essence, once per turn: deal 1 damage to the opposing Champion and heal 1.', {
    subtypes: ['Spirit', 'Avatar', 'Champion'], colors: ER, legendary: true, kw: [K.flying()],
    activated: [{ name: 'Solar Blessing', essence: 2, oncePerTurn: true, timing: 'any', effects: [{ t: 'damageChampion', n: 1, who: 'opp' }, { t: 'heal', n: 1, who: 'self' }], text: '2 Essence, once per turn: deal 1 damage to the opposing Champion and heal 1.' }],
  }),
  er.C('MUL-ER-C02', 'Sunfire Knight', 4, 4, 3, 'uncommon', 'First Strike. Lifelink.', { subtypes: ['Mortal', 'Knight'], colors: ER, kw: [K.firstStrike(), K.lifelink()] }),
  er.C('MUL-ER-C03', 'Pyrelight Cleric', 2, 2, 2, 'common', 'When summoned, deal 1 damage to the opposing Champion and heal 1.', {
    subtypes: ['Mortal', 'Cleric'], colors: ER,
    triggers: [{ event: 'summoned', effects: [{ t: 'damageChampion', n: 1, who: 'opp' }, { t: 'heal', n: 1, who: 'self' }], text: 'When summoned, deal 1 damage to the opposing Champion and heal 1.' }],
  }),
  er.C('MUL-ER-C04', 'Dawnbringer Dragoon', 5, 4, 4, 'uncommon', 'Vigilance. When this creature attacks, heal 1.', {
    subtypes: ['Mortal', 'Knight'], colors: ER, kw: [K.vigilance()],
    triggers: [{ event: 'attacked', effects: [{ t: 'heal', n: 1, who: 'self' }], text: 'When this creature attacks, heal 1.' }],
  }),
  er.T('MUL-ER-T01', 'Sanctum of the Radiant Pyre', 4, 'rare', 'Whenever one of your creatures attacks, it gains Lifelink until Dusk.', {
    subtypes: ['Sanctuary'], colors: ER,
    triggers: [{ event: 'attacked', effects: [{ t: 'grantKw', kw: [K.lifelink()], target: T.event(), dur: 'dusk' }], text: 'Whenever one of your creatures attacks, it gains Lifelink until Dusk.' }],
  }),
  er.S('MUL-ER-S01', 'Solarbrand', 3, 'uncommon', 'Target creature gets +1 Attack and Lifelink until Dusk.', {
    colors: ER,
    effects: [
      { t: 'buff', atk: 1, target: T.anyCreature(), dur: 'dusk' },
      { t: 'grantKw', kw: [K.lifelink()], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  er.S('MUL-ER-S02', 'Radiant Flare', 4, 'uncommon', 'Deal 3 damage to target attacking or blocking creature and heal 3.', {
    colors: ER,
    effects: [
      { t: 'damage', n: 3, target: T.attackingOrBlocking() },
      { t: 'heal', n: 3, who: 'self' },
    ],
  }),
  er.R('MUL-ER-R01', 'Rite of the Vigilant Dawn', 5, 'rare', 'Dusk countdown 2. When the last counter is removed, your creatures get +1 Attack and Lifelink until your next Dusk.', {
    subtypes: ['Vigil'], colors: ER,
    rite: countdown('dusk', 2, [{ t: 'buffOwn', atk: 1, dur: 'next-dusk' }, { t: 'buffOwn', grantKw: [K.lifelink()], dur: 'next-dusk' }], 'your creatures get +1 Attack and Lifelink until your next Dusk'),
  }),

  // ============================ VERDANT / UMBRAL ============================
  vu.C('MUL-VU-C01', 'Vessaly, the Rotgarden Matron', 5, 4, 4, 'rare', 'Deathtouch. Rotgarden Regrowth — 3 Essence, once per turn: return a creature costing 2 or less Essence from your Graveyard to the battlefield.', {
    subtypes: ['Plant', 'Avatar', 'Champion'], colors: VU, legendary: true, kw: [K.deathtouch()],
    activated: [{ name: 'Rotgarden Regrowth', essence: 3, oncePerTurn: true, timing: 'dawn', effects: [{ t: 'returnFromGraveyard', to: 'battlefield', maxEssence: 2, pick: 'auto-best' }], text: '3 Essence, once per turn: return a creature costing 2 or less Essence from your Graveyard to the battlefield.' }],
  }),
  vu.C('MUL-VU-C02', 'The Nightbloom Heart', 6, 5, 5, 'rare', 'Nightbloom Communion — 3 Essence, once per turn: create a 1/1 Spirit creature and heal 1.', {
    subtypes: ['Plant', 'Avatar', 'Champion'], colors: VU, legendary: true,
    activated: [{ name: 'Nightbloom Communion', essence: 3, oncePerTurn: true, timing: 'dawn', effects: [{ ...spirit }, { t: 'heal', n: 1, who: 'self' }], text: '3 Essence, once per turn: create a 1/1 Spirit creature and heal 1.' }],
  }),
  vu.C('MUL-VU-C03', 'Rotfarm Cultivator', 3, 2, 4, 'common', 'When summoned, create a 1/1 Spirit creature.', {
    subtypes: ['Plant', 'Mortal'], colors: VU,
    triggers: [{ event: 'summoned', effects: [{ ...spirit }], text: 'When summoned, create a 1/1 Spirit creature.' }],
  }),
  vu.C('MUL-VU-C04', 'Gravebloom Reaper', 5, 4, 5, 'uncommon', 'When another creature you control dies, create a 1/1 Spirit creature. Once per turn.', {
    subtypes: ['Undead', 'Plant'], colors: VU,
    triggers: [{ event: 'allyDied', oncePerTurn: true, effects: [{ ...spirit }], text: 'When another creature you control dies, create a 1/1 Spirit creature. Once per turn.' }],
  }),
  vu.T('MUL-VU-T01', 'Cemetery Grove', 3, 'uncommon', 'Once per turn, when a creature dies, you may pay 1 Essence to create a 1/1 Spirit creature.', {
    subtypes: ['Grove'], colors: VU,
    triggers: [{ event: 'anyCreatureDied', oncePerTurn: true, costEssence: 1, effects: [{ ...spirit }], text: 'Once per turn, when a creature dies, you may pay 1 Essence to create a 1/1 Spirit creature.' }],
  }),
  vu.S('MUL-VU-S01', 'Rot Harvest', 2, 'uncommon', 'Sacrifice a creature you control: create two 1/1 Spirit creatures.', {
    colors: VU,
    effects: [
      { t: 'sacrifice', target: T.ownCreature() },
      { t: 'token', n: 2, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' },
    ],
  }),
  vu.S('MUL-VU-S02', 'Spore Rot', 3, 'uncommon', 'Destroy target creature that has been dealt damage this turn.', {
    colors: VU,
    effects: [{ t: 'destroy', target: T.damagedCreature() }],
  }),
  vu.R('MUL-VU-R01', 'Rite of the Rotgarden', 4, 'rare', 'Dawn countdown 3. When the last counter is removed, return a creature costing 3 or less Essence from your Graveyard to the battlefield and create a 1/1 Spirit creature.', {
    subtypes: ['Ceremony'], colors: VU,
    rite: countdown('dawn', 3, [{ t: 'returnFromGraveyard', to: 'battlefield', maxEssence: 3, pick: 'auto-best' }, { ...spirit }], 'return a creature to the battlefield and create a 1/1 Spirit creature'),
  }),

  // ============================ VERDANT / ARCANE ============================
  va.C('MUL-VA-C01', 'Sylphaeris, Grove Archmage', 6, 5, 6, 'rare', 'Reach. At your Dawn, draw a card.', {
    subtypes: ['Mortal', 'Wizard', 'Champion'], colors: VA, legendary: true, kw: [K.reach()],
    triggers: [{ event: 'dawn', effects: [{ t: 'draw', n: 1, who: 'self' }], text: 'At your Dawn, draw a card.' }],
  }),
  va.C('MUL-VA-C02', 'Runesap Dryad', 2, 1, 3, 'common', 'When summoned, gain 1 temporary Essence and draw a card.', {
    subtypes: ['Plant', 'Druid'], colors: VA,
    triggers: [{ event: 'summoned', effects: [{ t: 'essence', n: 1, temp: true }, { t: 'draw', n: 1, who: 'self' }], text: 'When summoned, gain 1 temporary Essence and draw a card.' }],
  }),
  va.C('MUL-VA-C03', 'Windwise Owl', 3, 2, 2, 'common', 'Flying. When summoned, draw a card, then discard a card.', {
    subtypes: ['Beast'], colors: VA, kw: [K.flying()],
    triggers: [{ event: 'summoned', effects: [{ t: 'draw', n: 1, who: 'self' }, { t: 'discardChoice', n: 1, who: 'self' }], text: 'When summoned, draw a card, then discard a card.' }],
  }),
  va.C('MUL-VA-C04', 'Lorekeeper Treant', 5, 3, 7, 'uncommon', 'Guard. At your Dawn, gain 1 temporary Essence.', {
    subtypes: ['Plant', 'Titan'], colors: VA, kw: [K.guard()],
    triggers: [{ event: 'dawn', effects: [{ t: 'essence', n: 1, temp: true }], text: 'At your Dawn, gain 1 temporary Essence.' }],
  }),
  va.T('MUL-VA-T01', 'Arcane Grove', 4, 'rare', 'Once per turn, when you cast an Intervention, create a 1/1 Spirit creature.', {
    subtypes: ['Grove'], colors: VA,
    triggers: [{ event: 'interventionCast', oncePerTurn: true, effects: [{ ...spirit }], text: 'Once per turn, when you cast an Intervention, create a 1/1 Spirit creature.' }],
  }),
  va.S('MUL-VA-S01', 'Seed of Knowledge', 3, 'uncommon', 'Draw a card, then discard a card. Your Spirits get +0/+1 until Dusk.', {
    colors: VA,
    effects: [
      { t: 'draw', n: 1, who: 'self' },
      { t: 'discardChoice', n: 1, who: 'self' },
      { t: 'buffOwn', hp: 1, dur: 'dusk', subtypes: ['Spirit'] },
    ],
  }),
  va.S('MUL-VA-S02', 'Growth Insight', 3, 'uncommon', 'Gain 3 temporary Essence and draw a card.', {
    colors: VA,
    effects: [
      { t: 'essence', n: 3, temp: true },
      { t: 'draw', n: 1, who: 'self' },
    ],
  }),
  va.R('MUL-VA-R01', 'Rite of the Living Library', 3, 'uncommon', 'Dawn countdown 2. When the last counter is removed, draw two cards and gain 1 temporary Essence.', {
    subtypes: ['Ceremony'], colors: VA,
    rite: countdown('dawn', 2, [{ t: 'draw', n: 2, who: 'self' }, { t: 'essence', n: 1, temp: true }], 'draw two cards and gain 1 temporary Essence'),
  }),

  // ============================ VERDANT / RADIANT ============================
  vr.C('MUL-VR-C01', 'Aurvane, the Dawnlight Hart', 5, 3, 5, 'rare', 'Vigilance. Blessing of Dawn — 2 Essence, once per turn: your creatures get +1/+1 until Dusk.', {
    subtypes: ['Beast', 'Avatar', 'Champion'], colors: VR, legendary: true, kw: [K.vigilance()],
    activated: [{ name: 'Blessing of Dawn', essence: 2, oncePerTurn: true, timing: 'any', effects: [{ t: 'buffOwn', atk: 1, hp: 1, dur: 'dusk' }], text: '2 Essence, once per turn: your creatures get +1/+1 until Dusk.' }],
  }),
  vr.C('MUL-VR-C02', 'Sunpetal Warden', 3, 2, 4, 'common', 'Guard. When summoned, heal 1.', {
    subtypes: ['Plant'], colors: VR, kw: [K.guard()],
    triggers: [{ event: 'summoned', effects: [{ t: 'heal', n: 1, who: 'self' }], text: 'When summoned, heal 1.' }],
  }),
  vr.C('MUL-VR-C03', 'Grovelight Pilgrim', 4, 3, 5, 'uncommon', 'Vigilance. When summoned, gain 1 temporary Essence.', {
    subtypes: ['Mortal', 'Cleric'], colors: VR, kw: [K.vigilance()],
    triggers: [{ event: 'summoned', effects: [{ t: 'essence', n: 1, temp: true }], text: 'When summoned, gain 1 temporary Essence.' }],
  }),
  vr.C('MUL-VR-C04', 'Blessed Grovekeeper', 5, 3, 6, 'uncommon', 'Guard. When summoned, create a 1/1 Spirit creature and heal 1.', {
    subtypes: ['Plant'], colors: VR, kw: [K.guard()],
    triggers: [{ event: 'summoned', effects: [{ ...spirit }, { t: 'heal', n: 1, who: 'self' }], text: 'When summoned, create a 1/1 Spirit creature and heal 1.' }],
  }),
  vr.T('MUL-VR-T01', 'Sanctuary Grove', 5, 'rare', 'Once per turn, when you summon a creature, you may pay 1 Essence to heal 1.', {
    subtypes: ['Grove'], colors: VR,
    triggers: [{ event: 'allySummoned', oncePerTurn: true, costEssence: 1, effects: [{ t: 'heal', n: 1, who: 'self' }], text: 'Once per turn, when you summon a creature, you may pay 1 Essence to heal 1.' }],
  }),
  vr.S('MUL-VR-S01', 'Bark of Dawn', 3, 'uncommon', 'Target creature gets +0/+3 and Ward 1 until Dusk.', {
    colors: VR,
    effects: [
      { t: 'buff', hp: 3, target: T.anyCreature(), dur: 'dusk' },
      { t: 'grantKw', kw: [K.ward(1)], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  vr.S('MUL-VR-S02', 'Renewal Chant', 4, 'uncommon', 'Heal 3 and your creatures get +0/+2 until Dusk.', {
    colors: VR,
    effects: [
      { t: 'heal', n: 3, who: 'self' },
      { t: 'buffOwn', hp: 2, dur: 'dusk' },
    ],
  }),
  vr.R('MUL-VR-R01', 'Rite of the Gilded Grove', 4, 'rare', 'Dawn countdown 2. When the last counter is removed, heal 5 and create two 1/1 Spirit creatures.', {
    subtypes: ['Ceremony'], colors: VR,
    rite: countdown('dawn', 2, [{ t: 'heal', n: 5, who: 'self' }, { t: 'token', n: 2, atk: 1, hp: 1, subtypes: ['Spirit'], name: 'Spirit', token: 'TKN-SPIRIT' }], 'heal 5 and create two 1/1 Spirit creatures'),
  }),

  // ============================ UMBRAL / ARCANE ============================
  ua.C('MUL-UA-C01', 'Morvax, Quill of the Damned', 6, 5, 5, 'rare', 'Flying. Once per turn, when you cast an Intervention, draw a card, then discard a card.', {
    subtypes: ['Undead', 'Avatar', 'Champion'], colors: UA, legendary: true, kw: [K.flying()],
    triggers: [{ event: 'interventionCast', oncePerTurn: true, effects: [{ t: 'draw', n: 1, who: 'self' }, { t: 'discardChoice', n: 1, who: 'self' }], text: 'Once per turn, when you cast an Intervention, draw a card, then discard a card.' }],
  }),
  ua.C('MUL-UA-C02', 'Crypt Scholar', 2, 1, 3, 'common', 'When summoned, draw a card, then discard a card.', {
    subtypes: ['Undead', 'Wizard'], colors: UA,
    triggers: [{ event: 'summoned', effects: [{ t: 'draw', n: 1, who: 'self' }, { t: 'discardChoice', n: 1, who: 'self' }], text: 'When summoned, draw a card, then discard a card.' }],
  }),
  ua.C('MUL-UA-C03', 'Raven of Lost Words', 3, 2, 2, 'common', 'Flying. When summoned, your opponent discards a card at random.', {
    subtypes: ['Undead', 'Beast'], colors: UA, kw: [K.flying()],
    triggers: [{ event: 'summoned', effects: [{ t: 'discardRandom', n: 1, who: 'opp' }], text: 'When summoned, your opponent discards a card at random.' }],
  }),
  ua.C('MUL-UA-C04', 'Requiem Adept', 4, 3, 3, 'uncommon', 'When another creature you control dies, draw a card. Once per turn.', {
    subtypes: ['Undead', 'Wizard'], colors: UA,
    triggers: [{ event: 'allyDied', oncePerTurn: true, effects: [{ t: 'draw', n: 1, who: 'self' }], text: 'When another creature you control dies, draw a card. Once per turn.' }],
  }),
  ua.T('MUL-UA-T01', 'The Unwritten Codex', 4, 'rare', '2 Essence, exhaust: your opponent discards a card at random.', {
    subtypes: ['Library'], colors: UA,
    activated: [{ name: 'Unwritten Pages', essence: 2, exhaust: true, timing: 'any', effects: [{ t: 'discardRandom', n: 1, who: 'opp' }], text: '2 Essence, exhaust: your opponent discards a card at random.' }],
  }),
  ua.S('MUL-UA-S01', 'Tome of the Forgotten', 3, 'uncommon', 'Return a creature costing 2 or less Essence from your Graveyard to your hand. Draw a card, then discard a card.', {
    colors: UA,
    effects: [
      { t: 'returnFromGraveyard', to: 'hand', maxEssence: 2, pick: 'auto-best' },
      { t: 'draw', n: 1, who: 'self' },
      { t: 'discardChoice', n: 1, who: 'self' },
    ],
  }),
  ua.S('MUL-UA-S02', 'Shrouded Whispers', 3, 'uncommon', 'Your opponent discards a card at random. Draw a card.', {
    colors: UA,
    effects: [
      { t: 'discardRandom', n: 1, who: 'opp' },
      { t: 'draw', n: 1, who: 'self' },
    ],
  }),
  ua.R('MUL-UA-R01', 'Rite of Erasure', 5, 'rare', 'Dusk countdown 2. When the last counter is removed, your opponent discards two cards at random and you draw a card.', {
    subtypes: ['Ceremony'], colors: UA,
    rite: countdown('dusk', 2, [{ t: 'discardRandom', n: 2, who: 'opp' }, { t: 'draw', n: 1, who: 'self' }], 'your opponent discards two cards at random and you draw a card'),
  }),

  // ============================ UMBRAL / RADIANT ============================
  ur.C('MUL-UR-C01', 'Seraphelle, the Twilight Judge', 6, 5, 6, 'rare', 'Guard, Lifelink. Final Verdict — 3 Essence, once per turn: heal 2.', {
    subtypes: ['Spirit', 'Avatar', 'Champion'], colors: UR, legendary: true, kw: [K.guard(), K.lifelink()],
    activated: [{ name: 'Final Verdict', essence: 3, oncePerTurn: true, timing: 'any', effects: [{ t: 'heal', n: 2, who: 'self' }], text: '3 Essence, once per turn: heal 2.' }],
  }),
  ur.C('MUL-UR-C02', 'Penitent Ghoul', 2, 2, 2, 'common', 'When this creature is destroyed, heal 1.', {
    subtypes: ['Undead'], colors: UR,
    triggers: [{ event: 'died', effects: [{ t: 'heal', n: 1, who: 'self' }], text: 'When this creature is destroyed, heal 1.' }],
  }),
  ur.C('MUL-UR-C03', 'Custodian of Last Rites', 3, 2, 4, 'common', 'When another creature you control dies, heal 1.', {
    subtypes: ['Undead', 'Cleric'], colors: UR,
    triggers: [{ event: 'allyDied', effects: [{ t: 'heal', n: 1, who: 'self' }], text: 'When another creature you control dies, heal 1.' }],
  }),
  ur.C('MUL-UR-C04', 'Gravechant Prioress', 5, 3, 5, 'uncommon', 'Lifelink. When another creature you control dies, you may pay 1 Essence to heal 2.', {
    subtypes: ['Undead', 'Cleric'], colors: UR, kw: [K.lifelink()],
    triggers: [{ event: 'allyDied', costEssence: 1, effects: [{ t: 'heal', n: 2, who: 'self' }], text: 'When another creature you control dies, you may pay 1 Essence to heal 2.' }],
  }),
  ur.T('MUL-UR-T01', 'Reliquary of the Penitent', 4, 'rare', 'Once per turn, when your creature dies, heal 2.', {
    subtypes: ['Sanctuary'], colors: UR,
    triggers: [{ event: 'allyDied', oncePerTurn: true, effects: [{ t: 'heal', n: 2, who: 'self' }], text: 'Once per turn, when your creature dies, heal 2.' }],
  }),
  ur.S('MUL-UR-S01', 'Vessel of Last Rituals', 3, 'uncommon', 'Target creature gets +0/+2 and Lifelink until Dusk.', {
    colors: UR,
    effects: [
      { t: 'buff', hp: 2, target: T.anyCreature(), dur: 'dusk' },
      { t: 'grantKw', kw: [K.lifelink()], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  ur.S('MUL-UR-S02', 'Sanctioned Execution', 3, 'uncommon', 'Destroy target attacking or blocking creature. Heal 2.', {
    colors: UR,
    effects: [
      { t: 'destroy', target: T.attackingOrBlocking() },
      { t: 'heal', n: 2, who: 'self' },
    ],
  }),
  ur.R('MUL-UR-R01', 'Rite of the Pale Vigil', 4, 'rare', 'Dusk countdown 3. When the last counter is removed, heal 5 and your creatures gain Guard until your next Dusk.', {
    subtypes: ['Vigil'], colors: UR,
    rite: countdown('dusk', 3, [{ t: 'heal', n: 5, who: 'self' }, { t: 'buffOwn', grantKw: [K.guard()], dur: 'next-dusk' }], 'heal 5 and your creatures gain Guard until your next Dusk'),
  }),

  // ============================ ARCANE / RADIANT ============================
  ar.C('MUL-AR-C01', 'Seraphel, the Warden Star', 6, 4, 6, 'rare', 'Flying. Vigilance. Aegis of Stars — 2 Essence, once per turn: your creatures gain Ward 1 until Dusk.', {
    subtypes: ['Spirit', 'Avatar', 'Champion'], colors: AR, legendary: true, kw: [K.flying(), K.vigilance()],
    activated: [{ name: 'Aegis of Stars', essence: 2, oncePerTurn: true, timing: 'any', effects: [{ t: 'buffOwn', grantKw: [K.ward(1)], dur: 'dusk' }], text: '2 Essence, once per turn: your creatures gain Ward 1 until Dusk.' }],
  }),
  ar.C('MUL-AR-C02', 'Ilyara, Concord of Realms', 7, 6, 6, 'rare', 'Flying. Harmony of Realms — 4 Essence, once per turn: draw a card and heal 1.', {
    subtypes: ['Spirit', 'Avatar', 'Champion'], colors: AR, legendary: true, kw: [K.flying()],
    activated: [{ name: 'Harmony of Realms', essence: 4, oncePerTurn: true, timing: 'any', effects: [{ t: 'draw', n: 1, who: 'self' }, { t: 'heal', n: 1, who: 'self' }], text: '4 Essence, once per turn: draw a card and heal 1.' }],
  }),
  ar.C('MUL-AR-C03', 'Aegis Acolyte', 2, 1, 3, 'common', 'Ward 1. When summoned, heal 1.', {
    subtypes: ['Mortal', 'Cleric'], colors: AR, kw: [K.ward(1)],
    triggers: [{ event: 'summoned', effects: [{ t: 'heal', n: 1, who: 'self' }], text: 'When summoned, heal 1.' }],
  }),
  ar.C('MUL-AR-C04', 'Harmonious Archivist', 4, 3, 4, 'uncommon', 'Ward 1. Once per turn, when you cast an Intervention, heal 1.', {
    subtypes: ['Mortal', 'Wizard'], colors: AR, kw: [K.ward(1)],
    triggers: [{ event: 'interventionCast', oncePerTurn: true, effects: [{ t: 'heal', n: 1, who: 'self' }], text: 'Once per turn, when you cast an Intervention, heal 1.' }],
  }),
  ar.T('MUL-AR-T01', 'Chancel of the Silver Archive', 5, 'rare', 'Once per turn, when you cast an Intervention, you may pay 1 Essence to heal 2.', {
    subtypes: ['Library'], colors: AR,
    triggers: [{ event: 'interventionCast', oncePerTurn: true, costEssence: 1, effects: [{ t: 'heal', n: 2, who: 'self' }], text: 'Once per turn, when you cast an Intervention, you may pay 1 Essence to heal 2.' }],
  }),
  ar.S('MUL-AR-S01', 'Prism of Dawn', 3, 'uncommon', 'Draw a card. Target creature gains Ward 1 until Dusk.', {
    colors: AR,
    effects: [
      { t: 'draw', n: 1, who: 'self' },
      { t: 'grantKw', kw: [K.ward(1)], target: T.anyCreature(), dur: 'dusk' },
    ],
  }),
  ar.S('MUL-AR-S02', 'Warded Horizon', 4, 'rare', 'Counter target Intervention. Heal 3.', {
    colors: AR,
    effects: [
      { t: 'counter' },
      { t: 'heal', n: 3, who: 'self' },
    ],
  }),
  ar.R('MUL-AR-R01', 'Rite of the Starlit Vigil', 4, 'rare', 'Dawn countdown 2. When the last counter is removed, draw two cards and heal 3.', {
    subtypes: ['Vigil'], colors: AR,
    rite: countdown('dawn', 2, [{ t: 'draw', n: 2, who: 'self' }, { t: 'heal', n: 3, who: 'self' }], 'draw two cards and heal 3'),
  }),
];
