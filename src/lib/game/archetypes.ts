import type { DomainId } from './types';
import type { TestDeck } from './decks';

// ============================================================
// Phase 3 archetype registry — 15 single-domain archetypes
// (3 per domain) + 10 dual-domain combinations. The 15 archetype
// decks (A–O) and 10 dual showcase decks (X1–X10) prove the
// design in simulation and play. Strategic documentation:
// docs/PHASE3_ARCHETYPES.md.
// ============================================================

export interface ArchetypeDef {
  id: string;
  domain: DomainId;
  name: string;
  tagline: string;
  /** strategic objective */
  objective: string;
  /** preferred game length */
  length: string;
  /** how the archetype spends its Essence */
  curve: string;
  /** primary battlefield plan */
  plan: string;
  /** secondary win condition */
  secondaryWin: string;
  /** built-in weakness (protected by design) */
  weakness: string;
  /** how opponents beat it */
  counterplay: string;
  /** why pick this over the domain's other archetypes */
  whyPick: string;
  /** representative deck id in TEST_DECKS */
  deckId: string;
}

export const ARCHETYPES: ArchetypeDef[] = [
  // ---------------- Flame ----------------
  {
    id: 'flame-warpath',
    domain: 'flame',
    name: 'Warpath Aggression',
    tagline: 'The shortest line between two Sovereigns',
    objective: 'Reduce the opposing Sovereign to 0 before their late game exists.',
    length: 'Short — decisive by turn 8–12.',
    curve: 'Heavy 1–3, nearly nothing above 5.',
    plan: 'Deploy cheap Haste and Challenge bodies, force early trades, burn blockers away and go face.',
    secondaryWin: 'Momentum-grown board if the rush is walled.',
    weakness: 'Runs out of cards; folds to mass removal and Guard walls.',
    counterplay: 'Wall up, sweep after the overcommit, trade removal into their empty hand.',
    whyPick: 'The fastest clock in the game when the opponent stumbles.',
    deckId: 'A',
  },
  {
    id: 'flame-forge',
    domain: 'flame',
    name: 'Forge of Champions',
    tagline: 'One weapon, one wielder, one war',
    objective: 'Concentrate equipment and anthems into a single protected champion that ends the game.',
    length: 'Medium — turns 10–16.',
    curve: 'Even 2–6 with equipment as the payoff.',
    plan: 'Play resilient bodies (Ward/Vigilance), stack equipment on the best one, protect the investment with combat tricks.',
    secondaryWin: 'A second re-armed champion if the first is answered.',
    weakness: 'Loses to pinpoint removal answered at the right time; slow against combo burn.',
    counterplay: 'Destroy or bounce the equipped carrier; the equipment is then a dead card.',
    whyPick: 'When the meta is full of small trades, one 8/8 Ward First Strike soldier ends them.',
    deckId: 'B',
  },
  {
    id: 'flame-bloodrites',
    domain: 'flame',
    name: 'Blood Rites Sacrifice',
    tagline: 'Every soldier is ammunition',
    objective: 'Convert your own creatures into damage, Echoes and permanent growth at the moment of your choosing.',
    length: 'Short-medium — turns 8–14.',
    curve: 'Cheap fodder 1–3, payoffs 2–4.',
    plan: 'Fill the board with disposable bodies, then cash them: Blood Rite, Sudden Fury, the Bloodshrine, Blood Pact Sigil.',
    secondaryWin: 'Pyreborn and Momentum champions grown fat on the deaths.',
    weakness: 'A board wipe when the hand is empty ends the game on the spot.',
    counterplay: 'Exile their discard pile, kill the outlets before the fodder, refuse to trade.',
    whyPick: 'When opponents hide behind walls — deaths become direct damage over the top.',
    deckId: 'C',
  },
  // ---------------- Wilds ----------------
  {
    id: 'wilds-swarm',
    domain: 'wilds',
    name: 'Living Swarm',
    tagline: 'Count the bodies, then count again',
    objective: 'Overrun the board with quantity and convert creature count into damage and cards.',
    length: 'Medium — turns 9–15.',
    curve: 'Heavy 1–4, few expensive finishers.',
    plan: 'Make tokens every turn, stack attack triggers (Stampede Herald, Triumph-like anthems), alpha strike once wide enough.',
    secondaryWin: 'Elder Grove Council converts the wide board into a card engine.',
    weakness: 'Mass removal; single-target trades are irrelevant but sweeps are fatal.',
    counterplay: 'Sweep, race with evasion, keep their count under 4.',
    whyPick: 'When opponents play one big threat per turn — numbers blank their answers.',
    deckId: 'D',
  },
  {
    id: 'wilds-titanwood',
    domain: 'wilds',
    name: 'Titanwood Awakening',
    tagline: 'Outgrow the end of the world',
    objective: 'Ramp into the largest creatures in the set and win the long game by sheer scale.',
    length: 'Long — turns 14+.',
    curve: 'Ramp 2–4, titans 6–8.',
    plan: 'Accelerate Essence (Grove Nymph, Waystation), then deploy 6–8 cost titans faster than they can be answered.',
    secondaryWin: 'Sylvara herself grows every titan; a single unanswered Elder Treant ends games.',
    weakness: 'Slow starts; weak early interaction; vulnerable to countermagic and sacrifice edicts.',
    counterplay: 'Kill the ramp pieces, apply early pressure, answer the first titan and race.',
    whyPick: 'When the game goes long, nothing on the board is bigger.',
    deckId: 'E',
  },
  {
    id: 'wilds-evolution',
    domain: 'wilds',
    name: 'Evolution Engine',
    tagline: 'Invest in something that refuses to die',
    objective: 'Grow individual creatures each turn and protect the investment with equipment and health buffs.',
    length: 'Medium-long — turns 12–18.',
    curve: 'Steady 1–5 with equipment investment.',
    plan: 'Plant Bloom creatures (Everbloom Sapling, Chameleon Colossus), armor them (Barkwrap, Verdant Shrine), let compounding growth win.',
    secondaryWin: 'Nurturer and Wandering Grove convert replays into more growth.',
    weakness: 'Removal resets turns of investment; wide boards out-tempo it.',
    counterplay: 'Remove the grown creature immediately; exile it rather than trading.',
    whyPick: 'When opponents answer one threat per turn — every answer arrives too late.',
    deckId: 'F',
  },
  // ---------------- Umbral ----------------
  {
    id: 'umbral-retribution',
    domain: 'umbral',
    name: 'Grave Retribution',
    tagline: 'The discard pile is the second hand',
    objective: 'Fill the discard pile with threats and replay them until the opponent runs out of answers.',
    length: 'Long — turns 14+.',
    curve: 'Value 2–6, recursion payoffs 3–6.',
    plan: 'Trade early, recur late: Bonecaller, Tomb Colossus, Rite of Second Death and Beyond the Veil reuse everything.',
    secondaryWin: 'Soul Archivist turns opposing deaths into cards.',
    weakness: 'Graveyard exile is devastating; weak early pressure.',
    counterplay: 'Exile their discard pile (Void Catalogue, Funeral Light), close before recursion comes online.',
    whyPick: 'When the game becomes a war of attrition — every death is on layaway.',
    deckId: 'G',
  },
  {
    id: 'umbral-tithes',
    domain: 'umbral',
    name: 'Court of Tithes',
    tagline: 'Aristocrats: the body count is the engine',
    objective: 'Sacrifice fodder for Echoes and drain value until the opponent bleeds out.',
    length: 'Medium — turns 10–16.',
    curve: 'Fodder 1–3, engines 3–4.',
    plan: 'Flood with expendable bodies, then sacrifice them through Dark Harvest, Blood Tithe and the Bone Altar for compounding value.',
    secondaryWin: 'Reaper of Tithes and Cryptbound Executioner grow into finishers.',
    weakness: 'Depends on the outlets staying alive; wide boards fold to sweeps.',
    counterplay: 'Destroy the altars and payoffs, exile the fodder, apply evasive pressure.',
    whyPick: 'When opponents refuse to attack — their patience funds your engine.',
    deckId: 'H',
  },
  {
    id: 'umbral-blight',
    domain: 'umbral',
    name: 'Slow Blight',
    tagline: 'Corruption: the invoice always arrives',
    objective: 'Curse the opponent with delayed damage and discard while deathtouch walls hold the ground.',
    length: 'Long — turns 14+.',
    curve: 'Interaction 2–4, curses 1–3.',
    plan: 'Schedule curses (Cursebound Widow, Mortgage of Shadows, Ledger\'s Due), answer threats with deathtouch and removal, win the attrition race.',
    secondaryWin: 'Doomsayer and Inquisitor-style discard drains the opponent\'s options.',
    weakness: 'Very slow closing speed; curses can be outraced by fast decks.',
    counterplay: 'Kill the cursers before the schedule compounds; race with early aggression.',
    whyPick: 'When opponents rely on one key spell or a slow plan — the curses tax every step.',
    deckId: 'I',
  },
  // ---------------- Astral ----------------
  {
    id: 'astral-control',
    domain: 'astral',
    name: 'Starbound Control',
    tagline: 'Nothing resolves that you do not allow',
    objective: 'Answer every threat with counters and bounce, then close with protected Ward finishers.',
    length: 'Long — turns 14+.',
    curve: 'Interaction 2–4, finishers 6–8.',
    plan: 'Hold Interventions, counter what matters, bounce what lands, land a warded threat and protect it.',
    secondaryWin: 'Void Catalogue strips the opponent\'s recursion while you draw.',
    weakness: 'Fragile early board; wide attacks overwhelm one-at-a-time answers.',
    counterplay: 'Go wide, bait counters, resolve one must-answer threat under protection.',
    whyPick: 'When opponents telegraph their plan — every telegraph is a free trade.',
    deckId: 'J',
  },
  {
    id: 'astral-engine',
    domain: 'astral',
    name: 'Miracle Engine',
    tagline: 'Every spell casts the next one',
    objective: 'Chain cheap Miracles into a board that grows, drains and refuels with each cast.',
    length: 'Medium — turns 10–15.',
    curve: 'Spells 1–3, enablers 2–4.',
    plan: 'Cast Miracles every turn; Acolytes, Archivists and Stormglass Savant convert each cast into stats, damage and Essence.',
    secondaryWin: 'Skyfracture Drake and Nebula Weaver fly over the ground war.',
    weakness: 'Creatures are individually small; a single sweep resets the engine.',
    counterplay: 'Remove the payoffs, not the spells; attack before the engine discounts everything.',
    whyPick: 'When opponents interact on the board — your engine lives on the stack.',
    deckId: 'K',
  },
  {
    id: 'astral-prophecy',
    domain: 'astral',
    name: 'Foreseen Paths',
    tagline: 'Play tomorrow\'s turn today',
    objective: 'Use Foresee and Delay to shape draws and time a decisive delayed effect.',
    length: 'Medium-long — turns 12–18.',
    curve: 'Selection 1–3, delayed payoffs 2–4.',
    plan: 'Scry every turn (Fateweaver Loom, Foreseen Path), keep the answers coming, schedule Deferred Judgement for the perfect turn.',
    secondaryWin: 'Echo the Stars doubles the opponent\'s best spell against them.',
    weakness: 'Selection is not card advantage; falls behind raw card quantity.',
    counterplay: 'Apply pressure before the schedule aligns; exile the engines.',
    whyPick: 'When you want the control plan with a proactive clock attached.',
    deckId: 'L',
  },
  // ---------------- Radiant ----------------
  {
    id: 'radiant-bastion',
    domain: 'radiant',
    name: 'Unbroken Bastion',
    tagline: 'The wall is the win condition',
    objective: 'Become unattackable, then win the long game with an ever-growing defense.',
    length: 'Long — turns 14+.',
    curve: 'Walls 1–4, finishers 6–8.',
    plan: 'Stack Guard, Ward and Aegis shields; heal through chip damage; let Judgment Caller and Colossus end it.',
    secondaryWin: 'Funeral Light-style grave hate plus Lumen\'s Bastion as the panic button.',
    weakness: 'Slow closing speed; burn and evasion bypass the wall entirely.',
    counterplay: 'Go over (Flying, direct damage) or under (edicts, attrition); never attack into the wall.',
    whyPick: 'When opponents win through combat — this deck wins by refusing it.',
    deckId: 'M',
  },
  {
    id: 'radiant-crusade',
    domain: 'radiant',
    name: 'Dawn Crusade',
    tagline: 'One banner, every lance',
    objective: 'Build a coordinated knight army and win with overlapping anthems and lifelink.',
    length: 'Medium — turns 9–14.',
    curve: 'Knights 2–4, anthems 3–5.',
    plan: 'Deploy knights, stack Banner of the Order, Hall of Oaths and Standard-Bearer; attack as one host each turn.',
    secondaryWin: 'Lifelink stabilizes against aggro while the anthems grow.',
    weakness: 'Relies on multiple bodies; sweeps and edicts cut the army down.',
    counterplay: 'Sweep the board, keep the anthem permanents off the table, out-scale with bigger creatures.',
    whyPick: 'When you want Radiant\'s resilience with an actual clock.',
    deckId: 'N',
  },
  {
    id: 'radiant-inquisition',
    domain: 'radiant',
    name: 'Radiant Inquisition',
    tagline: 'Rules, and the price of breaking them',
    objective: 'Impose Edicts that choke the opponent\'s offense and punish every action they take.',
    length: 'Long — turns 14+.',
    curve: 'Edicts 3–4, punishers 3–5.',
    plan: 'Lock down cheap attackers with Edicts, punish spells (Inquisitor) and attacks (Judgment Caller), remove what slips through.',
    secondaryWin: 'The opponent concedes to a board they cannot profitably interact with.',
    weakness: 'Nearly no burst; faster decks that ignore the rules still win the race.',
    counterplay: 'Pay the edict tax with bigger creatures, remove the edict permanents, refuse to cast into punishers.',
    whyPick: 'When opponents rely on cheap swarms or spell engines — the rules are the removal.',
    deckId: 'O',
  },
];

export interface CombinationDef {
  /** sorted domain pair, e.g. 'flame+umbral' */
  id: string;
  primary: DomainId;
  secondary: DomainId;
  name: string;
  identity: string;
  deckId: string;
}

export const COMBINATIONS: CombinationDef[] = [
  { id: 'flame+umbral', primary: 'flame', secondary: 'umbral', name: 'Sacrificial Warfare', identity: 'Deaths feed the charge: sacrifice bodies for burn and Echoes, then raise them to attack again.', deckId: 'X1' },
  { id: 'wilds+radiant', primary: 'radiant', secondary: 'wilds', name: 'Living Fortress', identity: 'Grow a wide, rooted army and make every member a Guard wall that heals and compounds.', deckId: 'X2' },
  { id: 'astral+umbral', primary: 'astral', secondary: 'umbral', name: 'Forbidden Knowledge', identity: 'Foresee the future and index the dead: selection plus recursion out-values every trade.', deckId: 'X3' },
  { id: 'flame+astral', primary: 'flame', secondary: 'astral', name: 'Calculated Warfare', identity: 'Aggression with precision: burn plus Foresee turns reckless aggression into scheduled execution.', deckId: 'X4' },
  { id: 'radiant+astral', primary: 'radiant', secondary: 'astral', name: 'Absolute Order', identity: 'Edicts below, counters above: a rules engine on the board and a veto on the stack.', deckId: 'X5' },
  { id: 'flame+wilds', primary: 'wilds', secondary: 'flame', name: 'Stalking Predators', identity: 'The hunt: Beast packs that grow, must be blocked, and hit like a warband.', deckId: 'X6' },
  { id: 'flame+radiant', primary: 'radiant', secondary: 'flame', name: 'Crusade of Fire', identity: 'Oath-forged aggression: knights that grow on attack, backed by anthems and burn.', deckId: 'X7' },
  { id: 'wilds+astral', primary: 'wilds', secondary: 'astral', name: 'Communion', identity: 'Spells that take root: every Miracle grows the living congregation.', deckId: 'X8' },
  { id: 'wilds+umbral', primary: 'wilds', secondary: 'umbral', name: 'Rot and Renewal', identity: 'Compost the fallen: deaths become permanent growth on the survivors.', deckId: 'X9' },
  { id: 'radiant+umbral', primary: 'umbral', secondary: 'radiant', name: 'Last Rites', identity: 'The martyr contract: guardians whose deaths are invoiced as healing and Echoes.', deckId: 'X10' },
];

// ============================================================
// The 25 test decks: A–O (15 single-domain archetypes) and
// X1–X10 (one per two-domain combination). All lists are
// validated by content tests (legality, 40 cards, copy limits).
// ============================================================

export const TEST_DECKS: TestDeck[] = [
  {
    id: 'A',
    name: 'Warpath Vanguard',
    sovereign: 'aureth',
    archetype: 'flame-warpath',
    description: 'Cheap Haste and Challenge bodies, burn and combat tricks closing before turn 12.',
    list: [
      ['WAR-C01', 2], ['WAR-C02', 3], ['FLM-C21', 3], ['WAR-C04', 2], ['WAR-C12', 3],
      ['FLM-C20', 3], ['WAR-C08', 2], ['WAR-C06', 2], ['WAR-C05', 2], ['FLM-C18', 2],
      ['WAR-C13', 1], ['WAR-M03', 3], ['WAR-M01', 2], ['FLM-I05', 2], ['WAR-I02', 2],
      ['WAR-T02', 2], ['WAR-R01', 2], ['FLM-M08', 2],
    ],
  },
  {
    id: 'B',
    name: 'Ashen Forge',
    sovereign: 'aureth',
    archetype: 'flame-forge',
    description: 'Equipment champions: stack weapons on Ward bodies and grind the midgame.',
    list: [
      ['WAR-C01', 2], ['WAR-C03', 2], ['WAR-C04', 2], ['WAR-C05', 2], ['WAR-C10', 3],
      ['FLM-C17', 3], ['WAR-C09', 2], ['WAR-C13', 2], ['WAR-C14', 2], ['WAR-C16', 1],
      ['WAR-R02', 3], ['WAR-R03', 3], ['NEU-R02', 2], ['WAR-T03', 2], ['WAR-T04', 2],
      ['WAR-M01', 2], ['WAR-I02', 2], ['WAR-M05', 2], ['WAR-T01', 1],
    ],
  },
  {
    id: 'C',
    name: 'Blood Rites',
    sovereign: 'aureth',
    archetype: 'flame-bloodrites',
    description: 'Sacrificial warfare: cash bodies for burn, Echoes and permanent growth.',
    list: [
      ['WAR-C01', 2], ['WAR-C12', 3], ['WAR-C08', 3], ['FLM-C18', 3], ['FLM-C22', 3],
      ['WAR-C02', 2], ['FLM-C20', 2], ['WAR-C13', 2], ['FLM-C23', 2], ['WAR-C14', 1],
      ['WAR-C05', 1], ['FLM-M08', 3], ['FLM-I05', 3], ['WAR-M03', 2], ['WAR-T02', 2],
      ['FLM-T05', 1], ['WAR-RS04', 2], ['WAR-RS01', 1], ['WAR-R02', 1], ['WAR-C10', 1],
    ],
  },
  {
    id: 'D',
    name: 'Verdant Swarm',
    sovereign: 'sylvara',
    archetype: 'wilds-swarm',
    description: 'Go wide with tokens and convert creature count into damage and cards.',
    list: [
      ['NAT-C01', 3], ['NAT-C02', 3], ['WLD-C17', 2], ['NAT-C04', 2], ['WLD-C18', 3],
      ['NAT-C07', 1], ['NAT-C10', 2], ['WLD-C19', 3], ['WLD-C20', 3], ['NAT-C15', 1],
      ['NAT-C16', 1], ['NAT-M02', 3], ['WLD-M08', 2], ['NAT-I03', 2], ['NAT-RS01', 2],
      ['WLD-T05', 2], ['NAT-R01', 2], ['NAT-T03', 1], ['NAT-M03', 1], ['WLD-I05', 1],
    ],
  },
  {
    id: 'E',
    name: 'Titanwood',
    sovereign: 'sylvara',
    archetype: 'wilds-titanwood',
    description: 'Ramp into the largest creatures in the Realms and out-scale everything.',
    list: [
      ['WLD-C21', 2], ['NAT-C14', 3], ['NAT-C02', 2], ['NAT-C05', 2], ['NAT-C06', 2],
      ['NAT-C08', 3], ['NAT-C10', 1], ['NAT-C12', 1], ['NAT-C11', 1], ['NAT-C13', 1],
      ['NAT-C16', 1], ['WLD-C23', 1], ['NAT-M03', 2], ['NAT-M01', 1], ['NAT-I02', 2], ['WLD-I05', 1],
      ['NAT-RS02', 2], ['NAT-T04', 1], ['NAT-T01', 1], ['NAT-R03', 1], ['NEU-C01', 2],
      ['NEU-T02', 1], ['WLD-M07', 2], ['NAT-I01', 1], ['NAT-C04', 2], ['WLD-I05', 1],
    ],
  },
  {
    id: 'F',
    name: 'Evolution Grove',
    sovereign: 'sylvara',
    archetype: 'wilds-evolution',
    description: 'Bloom creatures compound every turn; armor the investment and win with scale.',
    list: [
      ['WLD-C21', 3], ['NAT-C04', 3], ['WLD-C22', 1], ['NAT-C01', 2], ['NAT-C02', 2],
      ['NAT-C06', 2], ['WLD-C23', 2], ['NAT-C10', 2], ['NAT-C15', 2], ['NAT-C11', 1], ['WLD-I05', 1],
      ['NAT-C16', 1], ['NAT-R02', 3], ['NAT-R03', 2], ['NAT-T01', 2], ['NAT-T03', 2],
      ['WLD-T05', 1], ['NAT-M01', 2], ['NAT-I01', 2], ['WLD-I05', 2], ['NAT-RS02', 2],
    ],
  },
  {
    id: 'G',
    name: 'Grave Retribution',
    sovereign: 'morvath',
    archetype: 'umbral-retribution',
    description: 'The discard pile is the second hand: trade, recur, repeat until they run out.',
    list: [
      ['DEA-C01', 2], ['DEA-C13', 3], ['DEA-C03', 2], ['DEA-C10', 3],
      ['DEA-C09', 3], ['DEA-C11', 2], ['UMB-C18', 2], ['DEA-C04', 2],
      ['DEA-C16', 1], ['UMB-C22', 2], ['DEA-M02', 3], ['DEA-M03', 2], ['DEA-M01', 2],
      ['DEA-RS02', 2], ['DEA-T04', 1], ['DEA-T02', 1], ['UMB-I06', 3], ['DEA-I03', 2],
      ['DEA-C14', 1], ['DEA-C06', 1],
    ],
  },
  {
    id: 'H',
    name: 'Court of Tithes',
    sovereign: 'morvath',
    archetype: 'umbral-tithes',
    description: 'Aristocrats: sacrifice fodder through the Altars for Echoes, damage and growth.',
    list: [
      ['DEA-C01', 3], ['UMB-C18', 3], ['DEA-C15', 3], ['DEA-C02', 2], ['DEA-C14', 3],
      ['DEA-C06', 3], ['UMB-C19', 3], ['UMB-C17', 3], ['DEA-C03', 3],
      ['UMB-C20', 1], ['DEA-M04', 3], ['UMB-I05', 3], ['DEA-T02', 2], ['DEA-T01', 1],
      ['DEA-R01', 1], ['UMB-I06', 1], ['DEA-C16', 1], ['DEA-C08', 1],
    ],
  },
  {
    id: 'I',
    name: 'Slow Blight',
    sovereign: 'morvath',
    archetype: 'umbral-blight',
    description: 'Corruption: curses on a schedule, deathtouch walls and the long drain.',
    list: [
      ['DEA-C01', 2], ['DEA-C02', 2], ['DEA-C04', 3], ['DEA-C05', 1], ['DEA-C06', 2],
      ['DEA-C10', 1], ['DEA-C11', 2], ['UMB-C21', 3], ['DEA-C15', 2], ['DEA-C16', 1],
      ['DEA-M03', 3], ['DEA-M05', 3], ['UMB-M07', 3], ['UMB-I06', 3], ['DEA-I01', 2],
      ['DEA-I03', 2], ['DEA-T03', 2], ['DEA-T01', 1], ['DEA-RS03', 2],
    ],
  },
  {
    id: 'J',
    name: 'Starbound Wardens',
    sovereign: 'zephyrion',
    archetype: 'astral-control',
    description: 'Counters, bounce and Ward bodies: nothing resolves that you do not allow.',
    list: [
      ['AST-C04', 3], ['AST-C10', 2], ['AST-C02', 2], ['AST-C03', 2], ['AST-C07', 1],
      ['AST-C14', 2], ['AST-C11', 2], ['AST-C12', 1], ['AST-M02', 3], ['AST-M03', 2],
      ['AST-M04', 2], ['AST-I01', 3], ['AST-I02', 2], ['AST-I04', 3], ['AST-I03', 2],
      ['AST-T04', 1], ['AST-R02', 1], ['AST-T03', 1], ['AST-M01', 3], ['AST-M05', 2],
    ],
  },
  {
    id: 'K',
    name: 'Conclave Scribes',
    sovereign: 'zephyrion',
    archetype: 'astral-engine',
    description: 'Cast a Miracle every turn and let the payoffs compound into a storm.',
    list: [
      ['AST-C01', 3], ['AST-C19', 2], ['AST-C02', 2], ['AST-C03', 2], ['AST-C06', 3],
      ['AST-C08', 3], ['AST-C17', 2], ['AST-C18', 2], ['AST-C13', 2], ['AST-C15', 1],
      ['AST-C11', 1], ['AST-C10', 1], ['AST-C04', 2],
      ['AST-M01', 3], ['AST-M05', 3], ['AST-M06', 1], ['AST-M08', 2],
      ['AST-T01', 1], ['AST-T02', 1], ['AST-R01', 2], ['AST-T04', 1],
    ],
  },
  {
    id: 'L',
    name: 'Foreseen Paths',
    sovereign: 'zephyrion',
    archetype: 'astral-prophecy',
    description: 'Foresee every draw, schedule the decisive effect, reflect their best spell.',
    list: [
      ['AST-C19', 3], ['AST-C02', 3], ['AST-C04', 2], ['AST-C13', 2], ['AST-C11', 2],
      ['AST-C10', 3], ['AST-C14', 1], ['AST-C12', 1], ['AST-M06', 1], ['AST-M08', 3],
      ['AST-M04', 1], ['AST-M01', 2], ['AST-M05', 2], ['AST-M07', 2], ['AST-M02', 1], ['AST-I01', 2], ['AST-I02', 1],
      ['AST-I04', 2], ['AST-T05', 2], ['AST-T03', 2], ['AST-RS04', 1], ['AST-R02', 1],
    ],
  },
  {
    id: 'M',
    name: 'Dawn Bastion',
    sovereign: 'luminara',
    archetype: 'radiant-bastion',
    description: 'Guard, Ward, Aegis shields and healing: the wall is the win condition.',
    list: [
      ['RAD-C01', 3], ['NAT-C03', 3], ['RAD-C03', 3], ['RAD-C04', 1], ['RAD-C08', 3],
      ['RAD-C06', 1], ['RAD-C05', 1], ['RAD-C09', 3], ['RAD-C11', 2], ['RAD-C12', 1],
      ['RAD-C16', 1], ['RAD-M01', 2], ['RAD-M03', 2], ['RAD-I01', 3], ['RAD-I02', 3],
      ['RAD-I04', 3], ['RAD-T01', 2], ['RAD-T04', 1], ['RAD-R02', 1], ['RAD-RS01', 1],
    ],
  },
  {
    id: 'N',
    name: 'Radiant Crusade',
    sovereign: 'luminara',
    archetype: 'radiant-crusade',
    description: 'Coordinated knights, overlapping anthems and lifelink pressure.',
    list: [
      ['RAD-C02', 3], ['RAD-C05', 3], ['RAD-C13', 3], ['RAD-C14', 3], ['WAR-C11', 3],
      ['RAD-C07', 2], ['RAD-C09', 2], ['RAD-C10', 2], ['NAT-C09', 2], ['RAD-C15', 1],
      ['RAD-C16', 1], ['RAD-C03', 1], ['WAR-M04', 3], ['RAD-M01', 2], ['RAD-R03', 3],
      ['RAD-T03', 2], ['RAD-T04', 1], ['RAD-I02', 1], ['NEU-R03', 1], ['RAD-C03', 1],
    ],
  },
  {
    id: 'O',
    name: 'Radiant Inquisition',
    sovereign: 'luminara',
    archetype: 'radiant-inquisition',
    description: 'Edicts choke the offense; Judgment punishes every spell and every attack.',
    list: [
      ['RAD-C01', 2], ['RAD-C03', 2], ['RAD-C17', 3], ['RAD-C18', 3], ['RAD-C06', 2],
      ['RAD-C05', 2], ['RAD-C09', 2], ['RAD-C11', 1], ['RAD-C12', 1], ['RAD-C16', 1],
      ['RAD-T05', 3], ['RAD-R04', 3], ['RAD-T02', 2], ['RAD-T01', 1], ['RAD-M02', 3],
      ['RAD-M03', 2], ['RAD-I03', 3], ['RAD-I02', 2], ['RAD-I04', 1], ['RAD-R02', 1],
    ],
  },

  // ---------------- Dual-domain showcase decks ----------------
  {
    id: 'X1',
    name: 'Sacrificial Warfare',
    sovereign: 'aureth',
    secondary: 'umbral',
    archetype: 'flame+umbral',
    description: 'Flame+Umbral: deaths feed the charge — burn now, raise the bodies, attack again.',
    list: [
      ['WAR-C01', 1], ['FLM-C20', 2], ['WAR-C08', 3], ['FLM-C18', 3], ['FLM-C22', 1], ['WAR-C09', 1],
      ['WAR-C13', 2], ['FLM-C21', 2], ['FLM-I05', 2], ['FLM-M08', 3], ['WAR-T02', 1],
      ['WAR-M03', 2], ['FLM-C23', 1], ['WAR-RS04', 1], ['WAR-RS01', 1], ['HYB-C01', 1], ['HYB-RS01', 1],
      ['UMB-C17', 2], ['DEA-C15', 3], ['DEA-M04', 3], ['DEA-T02', 2], ['UMB-I05', 2],
    ],
  },
  {
    id: 'X2',
    name: 'Living Fortress',
    sovereign: 'luminara',
    secondary: 'wilds',
    archetype: 'wilds+radiant',
    description: 'Radiant+Wilds: a wide, rooted army where every member is a Guard wall.',
    list: [
      ['RAD-C01', 2], ['RAD-C03', 3], ['RAD-C08', 2], ['RAD-C09', 3], ['RAD-C06', 2],
      ['RAD-C11', 2], ['RAD-M01', 2], ['RAD-I01', 2], ['RAD-I02', 2], ['RAD-T01', 1],
      ['RAD-R02', 1], ['RAD-T04', 1], ['RAD-C12', 1], ['HYB-T01', 2], ['HYB-C08', 2],
      ['WLD-C21', 3], ['NAT-C02', 3], ['WLD-C18', 2], ['NAT-R03', 2], ['WLD-T05', 2],
    ],
  },
  {
    id: 'X3',
    name: 'Forbidden Knowledge',
    sovereign: 'zephyrion',
    secondary: 'umbral',
    archetype: 'astral+umbral',
    description: 'Astral+Umbral: foresee the future and index the dead — selection plus recursion.',
    list: [
      ['AST-C02', 3], ['AST-C11', 3], ['AST-C04', 2], ['AST-C10', 3], ['AST-M02', 1],
      ['AST-M04', 2], ['AST-I01', 2], ['AST-T03', 2], ['AST-M01', 2], ['AST-M08', 2],
      ['AST-C19', 1], ['HYB-M01', 3], ['HYB-R01', 2],
      ['DEA-M02', 3], ['DEA-C10', 2], ['DEA-T04', 1], ['DEA-M03', 2], ['DEA-RS02', 2],
      ['DEA-C13', 2],
    ],
  },
  {
    id: 'X4',
    name: 'Calculated Warfare',
    sovereign: 'aureth',
    secondary: 'astral',
    archetype: 'flame+astral',
    description: 'Flame+Astral: aggression with precision — burn plus Foresee.',
    list: [
      ['WAR-C02', 3], ['FLM-C21', 2], ['WAR-C05', 3], ['FLM-C20', 2], ['WAR-C10', 2],
      ['WAR-C13', 2], ['WAR-M03', 3], ['WAR-I02', 2], ['WAR-T02', 2], ['HYB-M02', 3],
      ['WAR-C12', 2], ['WAR-C09', 2],
      ['AST-M01', 2], ['AST-M05', 2], ['AST-I04', 2], ['AST-C19', 3], ['AST-M02', 1], ['AST-I03', 1], ['AST-C04', 1],
    ],
  },
  {
    id: 'X5',
    name: 'Absolute Order',
    sovereign: 'luminara',
    secondary: 'astral',
    archetype: 'radiant+astral',
    description: 'Radiant+Astral: edicts below, counters above — rules on the board, veto on the stack.',
    list: [
      ['RAD-C03', 3], ['RAD-C06', 3], ['RAD-C17', 2], ['RAD-C09', 3], ['RAD-C12', 1],
      ['RAD-T05', 2], ['RAD-R04', 2], ['RAD-M02', 2], ['RAD-I02', 2], ['RAD-I04', 2],
      ['RAD-C08', 2], ['RAD-C01', 2], ['HYB-I01', 2],
      ['AST-I01', 3], ['AST-I02', 2], ['AST-M03', 2], ['AST-T04', 1],
      ['AST-C10', 2], ['AST-C14', 1], ['AST-C04', 1],
    ],
  },
  {
    id: 'X6',
    name: 'Stalking Predators',
    sovereign: 'sylvara',
    secondary: 'flame',
    archetype: 'flame+wilds',
    description: 'Wilds+Flame: the hunt — Beast packs that grow, must be blocked, and hit hard.',
    list: [
      ['NAT-C01', 3], ['WLD-C17', 3], ['NAT-C08', 2], ['NAT-C10', 2], ['WLD-C20', 2],
      ['NAT-M02', 2], ['NAT-R01', 2], ['NAT-C06', 2], ['NAT-C04', 2], ['WLD-M08', 2],
      ['NAT-C05', 1], ['NAT-I02', 1], ['WLD-I05', 1], ['WLD-C19', 1], ['NAT-I01', 1], ['HYB-C04', 2],
      ['WAR-C02', 3], ['WAR-C07', 2], ['FLM-C21', 2], ['WAR-M03', 1], ['WAR-I02', 1],
      ['WAR-C13', 1], ['FLM-C20', 1],
    ],
  },
  {
    id: 'X7',
    name: 'Crusade of Fire',
    sovereign: 'luminara',
    secondary: 'flame',
    archetype: 'flame+radiant',
    description: 'Radiant+Flame: oath-forged aggression — knights that grow on attack, backed by burn.',
    list: [
      ['RAD-C05', 3], ['RAD-C13', 3], ['RAD-C14', 3], ['WAR-C11', 2], ['RAD-C09', 2],
      ['RAD-C10', 2], ['RAD-T03', 2], ['WAR-M04', 3], ['RAD-R03', 2], ['HYB-C05', 3],
      ['HYB-M04', 2], ['RAD-C02', 1],
      ['WAR-C02', 2], ['WAR-M03', 3], ['WAR-I02', 2], ['FLM-C21', 2], ['WAR-T02', 1],
      ['FLM-C23', 1], ['WAR-C08', 1],
    ],
  },
  {
    id: 'X8',
    name: 'Communion',
    sovereign: 'sylvara',
    secondary: 'astral',
    archetype: 'wilds+astral',
    description: 'Wilds+Astral: spells that take root — every Miracle grows the congregation.',
    list: [
      ['NAT-C01', 1], ['NAT-C02', 3], ['WLD-C17', 2], ['WLD-C18', 3], ['NAT-C04', 3],
      ['WLD-C19', 3], ['WLD-C20', 2], ['NAT-M02', 3], ['HYB-C06', 3], ['NAT-C07', 3],
      ['NAT-C10', 1], ['WLD-M08', 3], ['NAT-C15', 1],
      ['AST-M01', 3], ['AST-M05', 3], ['AST-M06', 2], ['AST-I04', 1],
    ],
  },
  {
    id: 'X9',
    name: 'Rot and Renewal',
    sovereign: 'sylvara',
    secondary: 'umbral',
    archetype: 'wilds+umbral',
    description: 'Wilds+Umbral: compost the fallen — deaths become permanent growth.',
    list: [
      ['WLD-C21', 2], ['NAT-C04', 2], ['NAT-C02', 3], ['WLD-C18', 2], ['WLD-C19', 2], ['NAT-C07', 1],
      ['WLD-C23', 2], ['NAT-M02', 2], ['HYB-M03', 2], ['NAT-C06', 2], ['NAT-C10', 2],
      ['NAT-C15', 2], ['WLD-M08', 2], ['NAT-I02', 1], ['WLD-I05', 1], ['WLD-C22', 1],
      ['DEA-M04', 1], ['UMB-C17', 2], ['DEA-C14', 2], ['DEA-C06', 2], ['DEA-T02', 1],
      ['UMB-I05', 2], ['DEA-I03', 1],
    ],
  },
  {
    id: 'X10',
    name: 'Last Rites',
    sovereign: 'morvath',
    secondary: 'radiant',
    archetype: 'radiant+umbral',
    description: 'Umbral+Radiant: the martyr contract — guardians whose deaths pay out.',
    list: [
      ['DEA-C01', 2], ['DEA-C13', 2], ['DEA-C14', 3], ['DEA-C06', 3], ['UMB-C17', 2],
      ['DEA-M04', 2], ['DEA-M02', 2], ['DEA-T02', 2], ['HYB-C07', 3], ['UMB-C19', 2],
      ['DEA-C03', 2], ['DEA-I03', 2], ['DEA-C09', 1],
      ['DEA-C04', 2], ['RAD-C08', 2], ['RAD-I02', 2], ['RAD-M03', 2], ['RAD-R01', 2],
      ['RAD-T01', 1], ['RAD-I04', 1],
    ],
  },
];

export const ARCHETYPE_MAP = Object.fromEntries(ARCHETYPES.map((a) => [a.id, a]));

export function archetypeOfDeck(deck: TestDeck): ArchetypeDef | undefined {
  return ARCHETYPE_MAP[deck.archetype];
}

/** The five archetypes of one domain, in registry order. */
export function archetypesOfDomain(domain: DomainId): ArchetypeDef[] {
  return ARCHETYPES.filter((a) => a.domain === domain);
}
