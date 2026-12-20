# Sovereign Design — Echoes of Eternity (2026 Identity Rework)

This is the design bible of the identity rework: the five Sovereigns, their domains,
their strengths and weaknesses, their passive abilities and Ascendant Powers, the
strategic matrices, the ten preconstructed decks, the card-pool verdicts and the
weakness→counterplay traceability. It is the specification the code implements and
the balance simulations verify (see docs/IDENTITY_AUDIT.md for the baseline audit and
docs/BALANCE_CHANGELOG.md for the tuning evidence).

The design flows in one direction: **character identity → strategic identity →
mechanical identity → playable content.** Nothing below was generated backwards
from "a card that would be strong".

---

## 1. World frame (recap)

The Shattering broke the one world into the Shattered Realms. Five Sovereigns — an
emperor reforged from his own pyre, a forest that learned to march, an undertaker
who became the ledger of every death, a cartographer of the broken sky, and a
lamplighter whose one surviving lamp became the Order — contend for what remains.
They each interpret the same cataclysm differently, and each interpretation is a
way of *winning*.

---

## 2. The five Sovereigns

### 2.1 AURETH, THE ASHEN CROWN — Sovereign of the Dominion of Flame

**Identity.** Aureth Vaeltarion, the Ashen Crown, First Marshal of the Dominion of
Flame. A reforged mortal: the last Ember-Emperor, burned alive with his city when he
held the cataclysm's fire-line so civilians could flee, and sung back out of his own
pyre by the Dominion's ash-priests because their war-dead refuse to rest. He crowned
himself with his own melted crown. Seven feet of cooled slag-iron plate with
ember-orange seams, no face under the visor — only furnace light; the crown is
literal, fused to the skull and dripping slow fire. A duelist-general: formal,
precise, contemptuous of waste; rage as instrument, never as weather; keeps dueling
codes and buries worthy enemies in ash. The Shattering was **the Crucible** — a test
of worth the world failed. "Steel answers steel. Everything else is negotiation."
His ambition: forge the five domains into one Dominion crowned by open conquest —
and then be killed by someone worthier, and be buried as a soldier.

**Relationships.** Respects Sylvara as an honorable weight of war ("a forest that
marches"). Despises Morvath's ledger-keeping as theft of endings Aureth earned in
open battle. Considers Zephyrion "a coward with a telescope". Carries an old debt
to Luminara — she kept the lamps lit while his legions burned, and he has sworn the
First Light will never be taken by his force; their duels end in standoffs.

**Visual identity.** Broad-shouldered low-stance knight-emperor; cape of falling
ash; greatsword ("Oathbreaker's Edge", forged from the nine legions' melted swords)
held point-down like a scepter. 8 heads tall, exaggerated pauldrons, hollow
carbonized voids between plates; footprints of glowing coals. Materials: cooled
basalt, bronze, carbonized bone, ember. Palette: ember orange, charcoal black, ash
gray, arterial crimson. Iconography: the Ashen Crown, crossed swords over a pyre.
Architecture: war-bazaar arenas and basalt fortress-barracks on cinder plains under
permanent ashfall. Unmistakable silhouette without color: the crowned, caped,
sword-down stance.

**Strategic identity — how Aureth wants to win.** Early sustained combat damage.
He opens with cheap creatures carrying combat keywords, wins the trades that
follow with combat tricks and his passive, converts kills and hits into Echoes, and
closes with burn and the Wrath of the Ashen Crown before the opponent's late game
comes online.

- Preferred game length: **short** (target: decisive by turn ~8–12).
- Preferred board state: 2–4 aggressive creatures with First Strike / Trample /
  Flying / Haste; a combat temple or relic; an engine piece (Banner/Arena).
- Resource curve: heavy 1–3, light 5+, almost nothing at 7+ except finishers.
- Combat behavior: attacks every turn; trades only when the trade feeds him
  (Bloodshed) or is forced (Guard walls).
- Card types: creatures + combat-trick Interventions + burn Miracles.
- Interaction style: interaction *inside* combat (tricks, removal-light burn),
  not on the stack.
- Echo usage: kills/hits→Echo; the power is his finisher and comes online early.
- Primary win condition: Sovereign damage before turn 12.
- Alternative: board snowball via Bloodshed-grown champions if the rush is walled.
- Playing against Aureth: you are on a clock from turn 1. Either race him (few
  can), wall up with Guard + healing, or trade removal 1-for-1 into his hand —
  because he does not refill it. If you reach turn 12 with Health above ~12 and a
  stable board, you are favored: his late game is the weakest of the five.

### 2.2 SYLVARA, THE EVERGROWING — Sovereign of the Wilds of the Eternal

**Identity.** Sylvara Heartroot, the Evergrowing, Matriarch of the Wilds of the
Eternal. Not a queen of beasts — the regrowth itself given legs: a walking
old-growth dryad-treant hybrid, twelve feet of living wood, moss draping like
robes, rain-carved face, eyes like the green rings of a felled tree, flowers
opening where she grieves. Patient to the point of menace; speaks in seasons;
grudges measured in centuries; the forest's memory includes every axe. To her the
Shattering was **the Clearcut** — the world was mowed down. Her ambition: re-canopy
the entire world; the Sovereigns' war is a season of pruning, cities are saplings
that need thinning, and she intends to grow a tree through the Ashen Crown's chair.
"What is planted in patience is harvested in wrath."

**Relationships.** Sees Aureth as "fire that thinks it is a gardener" (grudging
respect: fire clears ground for seed). Mourns Morvath as "a compost bin that files
paperwork" — death that refuses to rot *usefully* is anathema. Finds Zephyrion's
charts adorable: "he measures; I am the measure". Holds the oldest covenant with
Luminara — canopy and lamplight keep each other honest; dawn needs trees and trees
need dawn.

**Visual identity.** Vast bell-shaped canopy-shoulders over a columnar trunk body
with a root-train; antler-branch crown; asymmetrical crown of canopy; hollows full
of small beasts; a rain of seeds where she walks. Monumental scale relative to the
other Sovereigns. Implements: the Verdant Grail (a living chalice that grows what
seed is placed in it) and her own limbs. Materials: heartwood, moss, amber sap,
lichen, blooming vine. Palette: deep forest green, spring chartreuse, amber, bark
brown. Iconography: the Worldseed spiral; canopy-over-crown. Architecture:
grove-cathedrals, root-bridges, sapling nurseries under old-growth canopy in
spore-fog clearings.

**Strategic identity — how Sylvara wants to win.** Inevitable board mass. She
spends the early game *planting* — cheap bodies, token generators — then converts
survivors into a permanently larger board (growth triggers, anthems), and finally
overruns with a Trample-pumped alpha strike or simply plays the largest creatures
in the set into a battlefield nobody can contest.

- Preferred game length: **long** (ramp; decisive turns 10–16).
- Preferred board state: as many creatures as possible; at least one growth
  engine (Nurturer / Heart of the Ancient Forest / Worldtree) ticking.
- Resource curve: wide early curve + heavy 5–8 top end (the biggest in the game).
- Combat behavior: attacks only when the math favors the swarm; walls with
  reach-plants otherwise.
- Card types: creatures, token Miracles/Interventions, anthem temples/relics.
- Interaction style: minimal — she interacts with the *board*, not the stack.
- Echo usage: swarm triggers (Grove of Beginnings, banner-like engines); the
  Verdant Awakening is her alpha-strike button.
- Primary win condition: mass attack with +1/+1 and Trample (the Overrun turn).
- Alternative: Titan ramp — out-top-end every other deck.
- Playing against Sylvara: kill the growth engines early and sweep the tokens
  before the anthem lands; never let her board survive a full turn cycle. If she
  reaches the late game with a canopy of 6+ grown bodies, you have lost the
  ground war and must win in the air or on the stack.

### 2.3 MORVATH, THE LAST SILENCE — Sovereign of the Umbral Court

**Identity.** Morvath, the Last Silence, Thane of the Umbral Court, Undertaker of
the World. The first lich — a mortal tally-keeper who became the ledger: a tall,
gaunt figure in moth-black funeral regalia, a bone-porcelain half-mask over a face
of ledger-lines, grave-dirt cufflinks, a hole in his chest where a heart should be
holding a single grave-light, moths where a court of hangers-on should be.
Courteous, unhurried, exact; grief as bureaucracy; he performs funerals for
civilizations and keeps the minutes. To him the Shattering was **the Great Filing
Error** — trillions of unlabeled dead. He alone kept working through the
cataclysm, logging them, and the weight of that grief condensed into a crown of
silence. His philosophy: "Every end is a ledger. I have read them all." Death is
not cruel; it is due process. What is paid should be reinvested. His ambition: to
complete the ledger of the world — every ending labeled — and then, at last, to
write his own.

**Relationships.** Files Aureth under "incineration without inventory" — burning
destroys records. Sends Sylvara formal thanks: her compost feeds his ledgers (their
border is the Realms' most peaceful; they trade endings). Respects Zephyrion as a
fellow archivist; they disagree on filing systems (fate vs. death). Luminara is his
opposite number — the dawn that undoes his entries; her page never fills; their
duels are silent, long, famously unresolved.

**Visual identity.** A tall vertical column of undertaker coat and high porcelain
collar; moth-wing shoulders; the Ledger of the Last Silence (a book the size of a
tombstone) on a chain; the Sexton's Quill that writes things out of the world.
Nine heads tall, thin as a folded page. Materials: bone-porcelain, moth-black wool,
tarnished silver, grave moss, candlewax. Palette: ink violet, moth black, bone
white, grave-green. Iconography: the Closed Eye; moth and quill; the empty chair.
Architecture: ossuary-halls, ledger libraries, funeral barges on dusk gravefield
canals; candle-forests; the hush between rain.

**Strategic identity — how Morvath wants to win.** Attrition with a positive
exchange rate. Every death pays him: his creatures die on his terms (sacrifice) or
the opponent's (toll), he harvests Echoes, and he spends them reanimating the best
corpse on schedule. Removal answers the opponent's threats; recursion ensures his
own never stay answered; hand attack and drain close a long game the opponent
cannot win a war of resources against.

- Preferred game length: **long** (engine parity by turn ~8, inevitability after).
- Preferred board state: 3–5 replaceable bodies + one sacrifice outlet (Bone
  Altar / Blood Tithe) + recursion engine ticking.
- Resource curve: even 1–5 with a top of 6–7 finishers; recursion makes every
  dead card live again.
- Combat behavior: blocks freely (deaths pay), attacks with deathtouch/lifelink.
- Card types: creatures with death-triggers, removal Miracles/Interventions,
  reanimation rituals.
- Interaction style: removal-first; stack interaction nearly absent.
- Echo usage: the richest economy of the five — the power (reanimate to
  battlefield) is his clock's heartbeat.
- Primary win condition: resource exhaustion — the opponent runs out of answers
  to recurring bodies.
- Alternative: hand attack pressure + Soulgorge lifelink drains; Thane as a
  hard closer.
- Playing against Morvath: do not trade happily (every trade feeds him); pressure
  him before his engine assembles; and if you can, attack the *graveyard itself* —
  Funeral Light and Void Catalogue unwrite his second hand. He is the only
  Sovereign whose resource zone can be attacked, which is his designed,
  exploitable dependence.

### 2.4 ZEPHYRION, THE STARBOUND SAGE — Sovereign of the Astral Conclave

**Identity.** Zephyrion, the Starbound Sage, First Cartographer of the Astral
Conclave. A mortal astronomer who mapped the sky until the sky started mapping him
back; now a figure of constellation-light in chart-silk, floating an inch above
every floor (he never touches ground), robes printed with drifting constellations,
one eye replaced by a lens, an astrolabe crown that slowly rotates. Detached,
precise, insatiably curious; speaks in measurements ("Your army measures seventy-four
decibels and zero consequences"). He predicted the Shattering four hours early —
enough to save the Conclave, not the world; his guilt is that he spent those four
hours confirming instead of shouting. When the old sky died the Conclave's
parallax instruments found a new star: him. To him the cataclysm was **the Frame
Shift**: every reference point fell out of alignment, and reality is now uncharted
water. "I have read the sky until the sky started reading back." Knowledge is the
only real territory; fate is an orbit — predictable with enough instruments. His
ambition: the completed Chart — a map of the Shattered Realms so complete it
*becomes* the territory (the parallax instruments say this is possible if all five
Sovereigns' datasets are merged; the Conclave does not intend to ask permission).

**Relationships.** Aureth is "an uncontrolled variable with excellent posture".
Sylvara is "the only other long-term dataset". Morvath is a respected colleague with
a catastrophically unscalable filing system. Luminara's dawn is the only
measurement he calls a courtesy.

**Visual identity.** A narrow floating column with vast sleeves and chart-silk
trains that end in star-points; an astrolabe halo behind the head; instruments
hanging asymmetrically off one side. Willowy, 8.5 heads. Implements: the Parallax
Astrolabe (focus and weapon — it focuses starlight into judgment) and the Ledger of
Skies. Materials: chart-silk, brass, starlight prisms, darkglass, ink of fallen
stars. Palette: deep indigo, starlight silver, aurora teal, ink black. Iconography:
the Compass-Star; the parallax triangle; dotted constellation lines. Architecture:
observatory-monasteries on stilts, lens-forests, the Spire Conclave above aurora
fields.

**Strategic identity — how Zephyrion wants to win.** Answer everything, then win
with information superiority. He draws more cards than the opponent, counters the
spells that matter, bounces the threats that land, and closes with protected
flying finishers the opponent never had the tools to answer. His power comes online
first (richest Echo generation) and it refuels itself.

- Preferred game length: **medium-long** (control by ~turn 8, close 10–16).
- Preferred board state: 1–2 Ward/flying bodies + card engine + open counter mana
  (Essence) — he plays at instant speed during the opponent's turn.
- Resource curve: light 1–3, tools 2–4, finishers 6–8.
- Combat behavior: blocks with Guard constructs; attacks in the air.
- Card types: Miracles (card advantage + answers), Interventions (counters,
  bounce), Guard/Ward constructs.
- Interaction style: the only stack-controlling Sovereign.
- Echo usage: earliest power online; the Insight refuels (draw 2 + gain 1 Echo).
- Primary win condition: evasive pressure while the opponent is out of answers.
- Alternative: card-difference fatigue — out-draw, out-answer, win with the last
  threat standing.
- Playing against Zephyrion: play cheap redundant threats fast (his answers are
  one-for-one), bait counters with threats you can afford to lose, and stick
  *permanents he cannot profitably answer* — his bounce hits creatures only and
  the Conclave cannot remove temples or relics. Against him the best strategy is
  width, not depth.

### 2.5 LUMINARA, THE DAWNKEEPER — Sovereign of the Radiant Order

**Identity.** Luminara, the Dawnkeeper, Grand Abbess of the Radiant Order, Keeper
of the First Light. A mortal woman, and deliberately the most human of the five: a
small, sturdy, utterly ordinary lamplighter in keeper's oilskins under a mantle of
candle-light, braided gray hair, burn-scarred hands, a brass lamplighter's pole
taller than she is, dawn glowing behind her shoulders — she casts her own weather.
Forty-one years of lamp-district service; during the Shattering she relit lamps
street by street behind the fire-line while cities burned, and one lamp never went
out — the First Light now lives in her lantern, and the Order gathered around it.
Humble, stubborn, immovable; courtesy as armor; never grandiose: "It's morning.
Again. You're welcome." To her the cataclysm was **the Long Night** — a night she
out-lit. "The dawn returns every single morning. So do we." Endurance is her
sacrament and hope is infrastructure — built, not felt. Her ambition is no
conquest: keep the First Light lit until the world reorganizes itself around it.
"The dawn is not a battle; it's a schedule." Her armies exist so the lamp can be
relit anywhere.

**Relationships.** Aureth owes her his legions' burials; their duels end in
standoffs. The oldest covenant with Sylvara (canopy and lamplight keep each other
honest). Morvath is her opposite number — the entry that refuses to close. To
Zephyrion she is "the only measurement I trust: dawn, on time, every day."

**Visual identity.** A short, square-shouldered silhouette; the long lantern-pole
over one shoulder like a halberd; a mantle of standing light falling like a bell.
Sturdy, seven heads tall. Distinctive: the First Light lantern at the pole's head,
a key-ring of lamp-keys, burn-scarred hands, dawn backlight. Materials: brass,
oiled canvas, dawnlight, pale stone, warm ivory. Palette: dawn gold, warm ivory,
pale rose, candle amber, slate shadow. Iconography: the Lantern-and-Circle, the
morning star, the unbroken horizon line. Architecture: abbey-lighthouses,
watchtowers of the morning watch, alabaster cloisters on dawn-lit walls.

**Strategic identity — how Luminara wants to win.** Outlast, then out-last. She
converts the early game into Health and a wall of Guard bodies, wins defensive
combat with protection tricks and Ward, heals off the damage that leaks, and wins
the long game with armored, vigilant, lifelink finishers behind a defense the
opponent has run out of tools to break.

- Preferred game length: **long** (locked by ~turn 10, closed 12–18).
- Preferred board state: 3–4 Guard/Ward bodies, one anthem (Banner / Cathedral /
  Choir), Health climbing.
- Resource curve: even 1–6, the best defensive bodies at 5–8.
- Combat behavior: rarely attacks before the wall is set; then attacks with
  vigilance and never stops.
- Card types: creatures (Knights/Clerics), anthem relics/temples, healing
  Miracles, Judgment removal.
- Interaction style: combat-time protection (Interventions), not stack control.
- Echo usage: block- and summon-trigger trickle; the Bastion is her panic button.
- Primary win condition: late-board lock with lifelink outracing the opponent,
  with the Morning Watch turning every stable board into a steady clock.
- Alternative: health-race reversal — out-heal the opponent's reach and win on
  accumulated advantage.
- Playing against Luminara: do not attack into the wall piecemeal (every block
  heals or grows her); go under it early before the anthems land, go over it with
  flying (her wall is ground-locked unless she pays for Reach), or out-draw her in
  the long game — she does not refill her hand well, and every answer she spends
  is one she does not get back.

---

## 3. Strengths and weaknesses (exactly three each)

Scales and wording are defined so that every line has actual gameplay meaning and
a mechanical reflection in the card pool (§9) and the traceability table (§7).

### 3.1 Aureth — the Crucible

| # | Strength | Why he excels | Enabling mechanics | Supporting cards | Deck consequence | Opponent's answer |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | **Early aggression & tempo** | Cheapest effective threats in the pool + Haste access means damage lands before answers are affordable | Haste, First Strike, low-cost bodies with combat keywords, burn | Vanguard Skirmisher, Dawnblade Duelist, Warfront Recruit, Warcry Omen, Ashen Retribution | Low curve (~14 cards ≤2E); tempo tools over card advantage | Early Guard walls, cheap spot removal, lifegain |
| A2 | **Combat superiority** | Attack buffs + First Strike + Trample + Deathtouch win most 1:1 combats; Bloodshed grows the winners permanently | Combat-trigger buffs, combat-trick Interventions, Dueling engines | Bloodshed (passive), Hall of Dueling, Sudden Fury, Aureth's Champion, Warlord of the Crimson Host | Pump density; attacks every turn | Refuse to block into tricks, chump with tokens, remove attackers outside combat |
| A3 | **Combat-fueled Ascendant engine** | Kills and hits convert into Echoes, so his finisher is online early and repeatedly | Echo-on-combat-event triggers, 4-Echo power | Ashen Herald, Banner of Conquest, Arena of Endless War, Blood Pact Sigil, Wrath of the Ashen Crown | ~6 Echo sources in deck; power as the closer | Deny combat events (don't trade), destroy the engines, outheal the burn |

| # | Weakness | Strategic limitation | Exposing mechanics | Insufficient card classes | Deck consequence | Opponent's exploitation |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | **Weak card advantage** | One real draw card in the domain (Rally the Hosts, 4E); no filtering or engines; the hand empties by turn 6–8 | No draw/selection effects; hand-disruption hits harder | Draw spells, loot engines | Must win on the initial resource wave; overloads early, starves late | Trade removal 1-for-1 into his hand; discard effects; simply survive to turn 10+ |
| A2 | **Poor late-game scaling** | Top-end is French-vanilla trample; no compounding engine; outclassed once boards stabilize | Nothing generates late advantage; buffs are temporary or single-target | Big protected bodies, engines | Fewer late threats; drafting curve trades late power for early tempo | Heal + wall up; the longer the game runs the more the odds invert |
| A3 | **Fragile board vs mass removal & chump walls** | Bodies are small; one sweeper resets the accumulated board; no recursion | No recursion, no wide-recovery, no token refill | Sweepers, recursion, tokens (1 copy Eternal Forge aside) | Slumps hard after a wipe mid-game | Chump-block with token swarms; sweep small bodies; blank the combat triggers by denying trades |

### 3.2 Sylvara — the Clearcut

| # | Strength | Why she excels | Enabling mechanics | Supporting cards | Deck consequence | Opponent's answer |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | **Board development & swarms** | Cheapest bodies per card in the pool (token generators double her board presence) | Token creation, summon triggers, mass anthems | Spore Colonist, Whispering Dryad, Bloomburst, Wildsong Herald, Ylva | ~10 token/swarm cards; win by mass | Sweep the tokens before anthems land; wide blockers |
| S2 | **Permanent growth** | Everything that survives gets bigger — the board becomes removal-resistant the longer it lives | Permanent +1/+1 triggers, growth rituals, anthems | Eternal Growth (passive), Wildseed Nurturer, Heart of the Ancient Forest, Oath of Ruin-analog (Worldtree Sanctuary, Rite of Renewal) | Values survivability + quantity over card quality | Kill growth engines on sight; sweep in the same turn the buffs land |
| S3 | **Late-game titans** | The biggest creatures in the set + mass pumps = the highest late-game ceiling | 7–8 cost bodies, Overrun finisher, anthem stacking | Worldseed Colossus, Elder Treant, Ylva, Verdant Awakening (power), Worldtree Sanctuary | Ramp curve toward 6–8; inevitability | Don't let the game reach that stage; win in the air or on the stack |

| # | Weakness | Strategic limitation | Exposing mechanics | Insufficient card classes | Deck consequence | Opponent's exploitation |
| --- | --- | --- | --- | --- | --- | --- |
| S1 | **Removal starvation** | One hard removal (Verdant Judgement, 4E) + one defensive removal (Snapping Vines, ≤3E attackers): cannot answer must-kill threats | Almost no destroy/damage effects; no stack answers | Removal density, counters | Engines and lords stick against her | Deploy your own engines freely; key permanents survive |
| S2 | **Slow, soft start** | Early turns are spent developing, not defending; small bodies + few guards early | 1–2 drops are 1/1–3/2 bodies with no board interaction | Early Guard bodies, cheap removal | Falls behind to fast starts; must stabilize via bodies | Rush before the canopy closes; punish the tempo spent on growth |
| S3 | **No stack interaction** | No counters, no response to combat tricks other than health buffs; instant-speed magic resolves against her freely | Zero counter effects; intervention tricks are stat-only | Counters, bounce, instant interaction | Combats she commits to can be blown out by tricks | Win key combats with Interventions; resolve spells unopposed |

### 3.3 Morvath — the Great Filing Error

| # | Strength | Why he excels | Enabling mechanics | Supporting cards | Deck consequence | Opponent's answer |
| --- | --- | --- | --- | --- | --- | --- |
| M1 | **The death-economy** | Trades always pay: deaths his own hand ends become Echoes (toll) and ammunition, and opponent kills pay the universal rule; the only Sovereign that *wants* bodies to die | Death triggers, sacrifice outlets, Echo harvest | Toll of the Last Silence (passive), Bone Altar, Blood Tithe, Dark Harvest, Grave Sparrow | Runs bodies into deaths deliberately; values cheap bodies over quality | Don't trade; starve the toll by killing nothing; exile the fodder |
| M2 | **Recursion inevitability** | The discard pile is a second hand; removal against him loses value every iteration | Return-from-discard (hand/battlefield), reanimation rituals | Beyond the Veil (power), Bonecaller, Tomb Colossus, Rite of Second Death, Sepulcher Gateway | Plays a longer game than the opponent's removal count | Graveyard hate (Funeral Light, Void Catalogue); refuse to engage the engine |
| M3 | **Removal suite** | The densest kill-craft of the five: destroys, −2/−2, deathtouch trades, finish-damaged | Destroy effects, stat debuffs, Deathtouch, damaged-target removal | Death's Grasp, Withering Grasp, Sudden Reaping, Necrotic Ooze, Rite of the Long Night | Removal-first deckbuilding; answers the opponent's best card | Don't overextend; bait removal with medium threats; Ward |

| # | Weakness | Strategic limitation | Exposing mechanics | Insufficient card classes | Deck consequence | Opponent's exploitation |
| --- | --- | --- | --- | --- | --- | --- |
| M1 | **Weak early board** | Cheap bodies are 1/1–2/2 and pay-to-die; before the engine assembles he exerts no pressure | Small bodies, engine setup turns | Early aggression bodies, tempo threats | Spends turns 1–4 assembling; behind on board | Pressure fast: the engine must assemble under fire |
| M2 | **Low closing speed** | Damage output is small-bodies-plus-drain; defensive decks out-sustain the grind | Low attack totals, few reach effects | Burn, big attackers, evasion | Long games vs healing stall out (Luminara walls him) | Heal + Guard; out-sustain his small drains |
| M3 | **Graveyard dependence** | His second hand is a zone that can be attacked; grave hate deletes the engine; Echo income needs deaths to happen | Recursion from discard; death triggers | Nothing — there is no in-faction answer to exile | Recursion lines collapse to topdecks | Play Funeral Light / Void Catalogue; keep his yard empty; refuse the sacrifices |

### 3.4 Zephyrion — the Frame Shift

| # | Strength | Why he excels | Enabling mechanics | Supporting cards | Deck consequence | Opponent's answer |
| --- | --- | --- | --- | --- | --- | --- |
| Z1 | **Card advantage & selection** | Deepest draw/loot in the set; always has the right card | Draw effects, loot triggers, draw rituals | Conclave's Insight (power), Celestial Wisdom, Conclave Spire, Void Scribe, Endless Cycle | Holds answers forever; wins card-difference | Cheap redundant threats (answers run out before threats do) |
| Z2 | **Stack control** | Only faction that answers spells: counters + bounce at instant speed | Counter effects, bounce, response-window timing | Refute the Void, Conclave Decree, Unraveling, Time Slip, Temporal Rift | Holds Essence open; punishes single big plays | Bait counters; play un-counterable value (triggered abilities, permanents) |
| Z3 | **Echo manipulation & tempo** | Richest Echo generation: power online first, refuels, compounds with temporary Essence | Echo triggers, temp Essence, passive | Astral Attunement (passive), Astral Familiar, Hall of Echoes, Fatespinner, Rite of Sealed Tomes | Earlier and more frequent powers than anyone | Kill the Echo batteries; force Essence spending on bodies |

| # | Weakness | Strategic limitation | Exposing mechanics | Insufficient card classes | Deck consequence | Opponent's exploitation |
| --- | --- | --- | --- | --- | --- | --- |
| Z1 | **Fragile early board** | Few cheap bodies; early turns are spent on card flow; Health bleeds to fast starts | High-cost bodies, setup creatures | Early blockers, lifegain | Behind on life and board by turn 5 in aggressive games | Rush; force the answers before he can afford them |
| Z2 | **Inefficient against width** | All answers are one-for-one; swarms out-count the hand | Single-target counters/bounce; no sweepers | Mass removal, own token swarms | Loses to go-wide strategies | Play many cheap threats, not one big one |
| Z3 | **No permanent answers** | Bounce returns threats (they come back); no in-faction permanent removal or recursion: nothing of his returns either and engines he cannot kill stick against him | Bounce-only interaction; no exile; no recursion | Permanent removal, recursion | Engine permanents (Bone Altar, Worldtree, Banner) run unchecked | Stick un-answerable engines; re-play bounced threats |

### 3.5 Luminara — the Long Night

| # | Strength | Why she excels | Enabling mechanics | Supporting cards | Deck consequence | Opponent's answer |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | **Sustain & resilience** | Healing density + highest Health-bodies; hardest to kill outright | Heal triggers/effects, high HP | Morning Watch (passive), Radiant Bastion (power), Benediction, Sunburst, Sanctuary of Dawn | Trades Health for time; punishes slow reach | Race with burst/Trample/inevitability rather than chip |
| L2 | **Defensive combat** | Guard + Ward + Vigilance + protection tricks: alpha strikes break on the wall | Guard forcing, Ward tax, vigilance, pump Interventions | Oathbound Sentinel, Aegis Champion, Righteous Shield, Hall of Oaths, Cathedral of First Light | Board survives combats; blocks for value | Evasion (Flying over Guard lines), sweepers, non-combat damage |
| L3 | **Late-game inevitability** | Biggest defensive bodies + lifelink outraces the endgame; anthems compound | Big vigilant bodies, lifelink, anthems | Radiant Colossus, Lumen, Dawnbringer Paladin, Banner of the Order, Cathedral | Wins the long game by default | Win before turn 10–12; out-draw her (she can't refill) |

| # | Weakness | Strategic limitation | Exposing mechanics | Insufficient card classes | Deck consequence | Opponent's exploitation |
| --- | --- | --- | --- | --- | --- | --- |
| L1 | **Low closing speed / tempo deficit** | Few early threats; wins late only; gives the opponent free developmental turns | Low early attack density | Early aggression, tempo burn | Deck does not punish slow starts | Deploy engines freely; out-tempo her |
| L2 | **Weak card advantage** | Draw is paid-for (Courier), slow (Chronicle), or expensive (Sunburst); in long games she runs out of answers first | Little draw/selection | Draw engines, filtering | The wall holds only while answers last | Out-draw her; force repeated answering; hand disruption |
| L3 | **Ground-locked defense, limited anti-air** | The wall is Guard-based ground; flying pressure bypasses it unless she invests in Reach | Guard lines do not block Flying without Reach | Reach bodies are 2 copies (Bulwark of Thorns, Elder Treant-type walls) | Air pressure taxes her plan | Fly over the wall; force her to hold back Reach bodies |

---

## 4. The five domains

Each domain is broader than its Sovereign (the Sovereign expresses one pole of it)
and supports at least two archetypes.

### 4.1 Dominion of Flame (aureth)
- **Core philosophy:** worth is proven in open combat; the crucible selects.
- **Culture:** legion households, dueling houses, arena-priests of the Ashen Crown;
  the worthy are buried in ash.
- **Political structure:** High Marshal (Aureth) + nine Legates; warbands pay tithe
  in victories.
- **Relationship with magic:** fire is a disciplined art in service of victory;
  battle-magic is honorable, avoidance-magic is despised "negotiation".
- **Military organization:** mortal spear legions, war-beast runners, siege
  constructs; arena musters.
- **Common creatures:** Mortals (soldiers, duelists, champions), war-Beasts,
  siege Constructs; the Avatar Koreth.
- **Civilizations & locations:** the Cinderhold, Warfront Bazaar, Hall of Dueling,
  Arena of Endless War, the Pyre Fields, Sanctum of the Ashen Crown.
- **Visual identity:** basalt + ember, crucibles, upward ashfall; crimson/charcoal.
- **Mechanical identity:** combat tempo — attack triggers, combat buffs, Haste,
  First Strike, Trample, burn, Echo from combat events.
- **Strengths:** aggression/tempo; combat superiority; reach (burn).
- **Weaknesses:** card advantage; late scaling; board-wipe fragility.
- **Signature mechanics:** combat-trick Interventions, Echo-on-combat rituals.
- **Secondary mechanics:** sacrifice-burst (Blood Pact), equipment champions.
- **Typical archetypes:** Cinder Vanguard (aggro); Ashen Warhost (combat midrange).

### 4.2 Wilds of the Eternal (sylvara)
- **Core philosophy:** regrowth is the only true victory; patience weaponized.
- **Culture:** grove-matriarchs, the Long Planting, seed-festivals; beast packs as
  citizens; herd law.
- **Politics:** the Canopy Circle around Sylvara, who is the marshaling organ, not
  the ruler.
- **Magic:** life as weather — growth is not cast, it is scheduled; druids are
  schedulers.
- **Military:** beast packs, treant siege-lines, spore colonization swarms.
- **Common creatures:** Beasts, Plants and Treants, Spirits (fae/dryads); the
  Avatar Ylva.
- **Locations:** Heartroot Canopy, the Hollowgreen (border forest, future
  expansion), Worldtree Sanctuary, moss-plains.
- **Visual:** heartwood, moss, amber; asymmetry; canopy bell.
- **Mechanical identity:** quantity → quality: tokens, permanent growth, mass
  anthems, the largest creatures, modest healing, reach walls, ambush.
- **Strengths:** board mass; growth scaling; late titans.
- **Weaknesses:** removal starvation; soft early turns; no stack interaction.
- **Signature mechanics:** token swarm + anthem; growth rituals.
- **Secondary mechanics:** ambush tokens, regeneration-heal.
- **Typical archetypes:** Verdant Swarm; Titanwood.

### 4.3 The Umbral Court (morvath)
- **Core philosophy:** death as due process; every ending accounted and reinvested.
- **Culture:** funeral guilds, ledger-law, the Court's etiquette, moths; funerals
  for civilizations.
- **Politics:** the Silent Thane + the Courts of Ash, Osseous and Silence;
  necro-notaries seal every act.
- **Magic:** necromancy as bureaucracy — contracts with the dead; the graveyard is
  an archive.
- **Military:** revenant retinues, grave-sparrow flocks, corpse constructs, tomb
  titans.
- **Common creatures:** Undead, Spirits, charnel Beasts; the Avatar Thane.
- **Locations:** the Court of Silence, Ossuary of Names, Crypt of Echoing Souls,
  funeral barge canals, dusk gravefields.
- **Visual:** bone-porcelain + moth-black + grave-green; hush and candlewax.
- **Mechanical identity:** attrition — sacrifice outlets, death triggers, Echo
  harvest, recursion, hand attack, deathtouch, lifelink drain.
- **Strengths:** death economy; recursion; removal density.
- **Weaknesses:** early board; closing speed; graveyard dependence.
- **Signature mechanics:** sacrifice→Echo engines; reanimation rituals.
- **Secondary mechanics:** hand attack; drain.
- **Typical archetypes:** Umbral Mound; Veil of Silence.

### 4.4 The Astral Conclave (zephyrion)
- **Core philosophy:** knowledge is territory; fate is an orbit; measure everything.
- **Culture:** observatory-monasteries, star-guilds, prediction duels, the Ledger
  of Skies.
- **Politics:** Conclave of Oracles chaired by the First Cartographer; guild
  autonomy with chart tithes.
- **Magic:** magic as instrumentation — spells are measurements, counters are
  "corrections to the record".
- **Military:** construct sentinels, arcanist cadets, ward-projector batteries.
- **Common creatures:** Mortal Arcanists, Constructs, echo-Spirits, Titans; the
  Avatar Echo of Eternity.
- **Locations:** Spire Conclave, Hall of Echoes, Observatory of Fates,
  lens-forests.
- **Visual:** indigo + starlight silver; dotted constellation lines; brass
  instruments.
- **Mechanical identity:** answer-and-draw — card advantage, counters, bounce, Ward,
  Echo generation, temporary Essence, flying finishers.
- **Strengths:** card advantage; stack control; Echo tempo.
- **Weaknesses:** fragile board; anti-width inefficiency; no permanent answers.
- **Signature mechanics:** the counter suite; the card engines.
- **Secondary mechanics:** Ward walls; grave-unwriting (Void Catalogue).
- **Typical archetypes:** Conclave Scribes; Starbound Wardens.

### 4.5 The Radiant Order (luminara)
- **Core philosophy:** endurance as sacrament; hope as infrastructure.
- **Culture:** the Vigil (watch rotations), oath-keeping, lamplighter liturgy, the
  morning watch.
- **Politics:** Grand Abbess + Council of Wardens; abbey-commanderies.
- **Magic:** light as service — healing, warding, judgment; magic that *keeps*
  things rather than takes them.
- **Military:** knight retinues, cleric choirs, shield-line infantry, radiant
  constructs.
- **Common creatures:** Knights and Clerics, choir Spirits, radiant Constructs,
  the Colossus, the Avatar Lumen.
- **Locations:** the First Light abbey-lighthouse, Bastion Chapel, Cathedral of
  First Light, the dawn walls.
- **Visual:** dawn gold + ivory + slate; lantern circles; morning light.
- **Mechanical identity:** the wall — Guard, Ward, Vigilance, lifelink, healing,
  anthems, Judgment removal, grave sanctification.
- **Strengths:** sustain; defensive combat; late inevitability.
- **Weaknesses:** closing speed; card advantage; ground-locked defense.
- **Signature mechanics:** Guard+Ward+lifelink walls; anthem stacking.
- **Secondary mechanics:** Judgment removal; sanctification (grave hate).
- **Typical archetypes:** Dawn Bastion; Radiant Crusade.

---

## 5. Strategic identity matrix

Scale 1–5. Values reflect the mechanical reality of the redesigned pools (they are
the specification the balance report is judged against, not flavor).

| Axis | Aureth | Sylvara | Morvath | Zephyrion | Luminara |
| --- | --- | --- | --- | --- | --- |
| Aggression | 5 | 3 | 2 | 2 | 2 |
| Defensive capability | 2 | 3 | 3 | 3 | 5 |
| Board development | 3 | 5 | 3 | 2 | 3 |
| Card advantage | 1 | 2 | 3 | 5 | 2 |
| Resource efficiency | 4 | 3 | 5 | 4 | 3 |
| Removal | 3 | 1 | 5 | 2 | 2 |
| Stack counterplay | 1 | 1 | 1 | 5 | 1 |
| Recursion | 1 | 1 | 5 | 1 | 1 |
| Combat superiority | 5 | 3 | 3 | 2 | 4 |
| Late-game power | 2 | 5 | 4 | 4 | 5 |
| Resilience | 2 | 4 | 4 | 3 | 5 |
| Flexibility | 2 | 2 | 3 | 5 | 2 |

No two Sovereigns share the same top-two axes; each has a unique fingerprint
(Aureth = aggression+combat; Sylvara = development+late; Morvath = efficiency+recursion;
Zephyrion = cards+stack; Luminara = defense+resilience).

### 5.1 Matchup interaction matrix

The matrix is deliberately **not** rock-paper-scissors: every edge below is a
*tendency* with a named lever, and the simulations must show 45–55% pooled rates
with meaningful counterplay, not auto-wins.

| Matchup | Tendency | The lever (skill + tools can flip it) |
| --- | --- | --- |
| Aureth vs Sylvara | Aureth slightly favored | Sylvara's walls (Brambleling/Bulwark) + heal buy time; if the canopy closes before turn 8, the titan end-game flips it. Aureth must respect Trample math. |
| Aureth vs Morvath | Aureth favored | Morvath's cheap deaths *pay him* — blocking with Grave Sparrows and Acolytes converts the rush into his Echo economy. Aureth must choose between racing (feeds the toll) and trading (feeds Bonecaller). Grave hate does not exist in Flame; his lever is closing before Rite of Second Death resolves. |
| Aureth vs Zephyrion | Aureth favored early | Zephyrion's counters tax the *tricks*, not the bodies; the rush can be answered only one creature at a time. Zephyrion's lever: bounce + Ward wall long enough for fliers to race back — his Health margin is thin. |
| Aureth vs Luminara | Even; the classic race-vs-wall | Guard forcing redirects the rush into walls; heal + the Bastion erase chip damage; Aureth's lever is burn reach + the Wrath to go over the wall (direct damage bypasses Guard). |
| Sylvara vs Morvath | Even | The two attrition engines collide: her bodies are bigger but his removal kills the growth engines; his recursion outlasts her removal *count*, but she has no grave hate — a genuine tension decided by sequencing. |
| Sylvara vs Zephyrion | Sylvara favored | Width beats one-for-one answers — his structural weakness. Zephyrion's lever: bounce the anthems' carriers and win the air with Ward fliers before the ground seals. |
| Sylvara vs Luminara | Luminara favored | The wall out-heals the swarm's chip damage and Colossus bodies match titans. Sylvara's lever: Trample over the Guard line + Verdant Awakening as a surprise alpha strike. |
| Morvath vs Zephyrion | Morvath favored | Morvath's engines are permanents the Conclave cannot remove (no permanent answers) and every countered spell still leaves the corpse. Zephyrion's lever: Void Catalogue unwrites the graveyard — his only true counterplay tool in this matchup, and the reason it exists. |
| Morvath vs Luminara | Luminara favored | Out-sustain his small drains (his closing-speed weakness); Judgement removal breaks the sacrifice board. Morvath's lever: hand attack (Wailing Specter, Doomsayer) strips her *already-weak* card advantage — attacking her weakness specifically. |
| Zephyrion vs Luminara | Zephyrion favored | The card-advantage mismatch tells over a long game (her weakness L2); counters tax her Judgment/Benediction suite. Luminara's lever: her threats are cheap enough to play through counters, and the Bastion buys the turns the clock needs. |

Where tactical skill overcomes unfavorable matchups: blocking/trade discipline
(vs Aureth), sequencing growth engines before bodies (vs Morvath), baiting counters
with expendables (vs Zephyrion), and evasion deployment (vs Luminara).
Deliberately exploitable weaknesses are listed in §7's traceability table with the
exact counterplay cards.

---

## 6. Passives and Ascendant Powers (redesigned)

The 4-Echo cost, own-Creation timing and once-per-turn restriction are **unchanged**
(the engine's `CFG.powerEchoCost` / `powerOncePerTurn`). Every passive resolves
immediately (identity abilities, not stackable spells) — the existing data-driven
passive system with no engine changes.

| Sovereign | Passive (rules text) | Ascendant Power (rules text) |
| --- | --- | --- |
| **Aureth** | **Bloodshed** — The first time each turn one of your creatures destroys an opposing creature in combat, that creature gets +1 Attack permanently. | **Wrath of the Ashen Crown** — Pay 4 Echoes: deal 3 damage to the opposing Sovereign and 2 damage to each opposing creature. |
| **Sylvara** | **Eternal Growth** — The first time each turn you summon a creature costing 3 or more Essence, it gets +1/+1 permanently. | **Verdant Awakening** — Pay 4 Echoes: create two 1/1 Spirit creatures, then your creatures get +1/+1 and Trample until Dawn. |
| **Morvath** | **Toll of the Last Silence** — The first time each turn a creature you control is sacrificed or destroyed by your own effect, gain 1 Echo. | **Beyond the Veil** — Pay 4 Echoes: return a creature costing 4 or less Essence from your discard pile to the battlefield. |
| **Zephyrion** | **Astral Attunement** — The first time each turn you cast a Miracle, gain 1 Echo. | **Conclave's Insight** — Pay 4 Echoes: draw 2 cards, then gain 1 Echo. |
| **Luminara** | **Morning Watch** — At your Creation, if you control 3 or more creatures, heal 2 and your creatures get +1 Attack until Dawn. | **Radiant Bastion** — Pay 4 Echoes: heal 4, and your creatures get +0/+2 and gain Guard until Dawn. |

Design notes, constraints and counterplay:

- **Aureth** — the passive changed from a temporary +1 to a *permanent* growth on
  the killer: slower than a combat trick, but it expresses "champions blooded in
  the crucible grow". It is gated once per turn and requires *winning* a combat, so
  it cannot snowball without board control — opponents stop it by refusing trades
  and removing the killers. The power replaced a team attack-buff (which duplicated
  eight domain cards) with the closing burn: 3 damage to the face clears the clock
  and the 2-damage sweep clears the chump-block wall in front of it — reach over
  Guard walls is Aureth's designed answer to Luminara and the reason his aggro deck
  can actually finish. Counterplay to the power: healing, and removing his
  creatures (the Echo engines are combat-event-based).
- **Sylvara** — +1/+1 (was +0/+1) on 3+ cost summons is the growth theme made
  literal; it stays gated and conditional. The power is the Overrun — the single
  most iconic green-style finisher — creating two bodies *and* pumping the team
  with Trample for the alpha turn. Counterplay: sweep in response windows, hold
  chump blockers, deny her board before turn 8.
- **Morvath** — the passive is the death-toll: deaths **his own hand ends**
  (sacrifices and his own effects) pay him, while deaths caused by the opponent
  pay only the universal Fallen Presence rule — the two rules no longer
  double-dip the same death, and blocking walls cannot farm the toll simply by
  dying to attackers. Capped at 2 Echoes/turn like all generation. The power
  returning a body **to the battlefield** (was: to hand, ≤2 cost) is the payoff
  the sacrifice archetype lacked; it is deliberately answerable by graveyard
  hate — the counterplay the Umbral matchups needed.
- **Zephyrion** — passive and power are kept mechanically (they were already the
  healthiest expression of "spell tempo economy") but they now sit inside a
  designed identity (the only stack-controlling Sovereign) and their domains no
  longer duplicate them with eight redundant Echo cards (three were reworked).
- **Luminara** — the passive became the **Morning Watch**: the conditional heal
  is kept, and the garrison gains +1 Attack until Dawn — the dawn cycle is now a
  *clock*, not just a shield: the wall heals every turn and swings with the
  morning light. This is the piece Radiant lacked mechanically (a win condition
  that functions under AI play — measured in the balance iterations: Luminara
  rose from 35.7% to the 44–46% band when it landed). The power adds **Guard
  until Dawn** to the +0/+2: the Bastion becomes a true emergency wall that
  redirects an alpha strike into her bodies — defense as an active decision.
  Counterplay: Trample, direct damage and mass removal all ignore the Guard wall.

---

## 7. Weakness → counterplay traceability

The format required by the design directive; every row is implemented in the card
pool (see §9 verdict tables for the exact cards).

### Aureth

| Weakness | Mechanical consequence | Opponent exploitation | Available counterplay |
| --- | --- | --- | --- |
| Weak card advantage | Hand empties by turn ~7; no filtering | 1-for-1 removal into threats; discard attacks | Rally the Hosts (4E draw 2, inefficient by design), Warfront Bazaar tempo, Warshriek Harrier evasion — partial by design |
| Poor late scaling | No compounding engine; vanilla top-end | Heal + wall, stall to turn 12+ | Koreth as a real finisher, Wrath reach, Oath of Ruin permanent anthem — keeps the late game *playable*, not strong |
| Fragile vs sweeps & chump walls | One sweeper resets the board | Token chump-blocks; Cinder Storm/Long Night effects | Aegis of the Ninth Legion (Ward tax on targeted removal), Oath of Ruin anthems growing bodies out of sweep range, Eternal Forge rebuilding — recovery exists at a cost, never immunity |

### Sylvara

| Weakness | Mechanical consequence | Opponent exploitation | Available counterplay |
| --- | --- | --- | --- |
| Removal starvation | Cannot answer key threats/engines | Deploy lords and temples freely | Verdant Judgement (4E, inefficient by design), Snapping Vines (attackers ≤3E only) |
| Slow, soft start | Behind on board and Health early | Rush before the canopy closes | Brambleling + Bulwark walls, Pack Ambush flash-blockers, Renewing Rain heal — sparse and costly by design |
| No stack interaction | Combats blow out to tricks; spells resolve freely | Instant-speed play against her committed attacks | Nature's Ward stat-trick, WLD-I05 attack-negation — she can protect *stats*, never spells |

### Morvath

| Weakness | Mechanical consequence | Opponent exploitation | Available counterplay |
| --- | --- | --- | --- |
| Weak early board | No pressure before turn 4–5 | Early rush while the engine assembles | Ossuary of Names debuff, Sudden Reaping finish-damaged, Revenant stabilizer — defensive tools, not tempo |
| Low closing speed | Grind outsprinted by healing | Sustain + walls out-last the drains | Thane as hard closer, Wailing Specter evasive pressure + hand attack, Rite of Escalation-style reach does not exist — closing is genuinely slow by design |
| Graveyard dependence | Engine deleted by exile effects | Funeral Light / Void Catalogue empty the second hand | Death's Grasp/Long Night removal protecting the board, Bloodmoon Chronicle drawing *before* the yard is hit — he can slow the bleeding, never cancel the hate |

### Zephyrion

| Weakness | Mechanical consequence | Opponent exploitation | Available counterplay |
| --- | --- | --- | --- |
| Fragile early board | Health bleeds during setup turns | Fast starts force bad blocks | Runebound Sentinel + Runed Staff walls, Phase Shield Ward, Leviathan bodies — defensive density exists but is the pool's most expensive |
| Inefficient vs width | One-for-one answers vs many threats | Token swarms and cheap curves | Void Catalogue is single-target too; his real anti-wide tools are Cinder-Storm-tier *neutral* sweepers only — structurally weak by design |
| No permanent answers | Bounced threats return; engines stick | Re-play bounced bodies; deploy permanents | Temporal Rift buys turns, Void Catalogue (grave hate) is the one permanent answer — narrow by design |

### Luminara

| Weakness | Mechanical consequence | Opponent exploitation | Available counterplay |
| --- | --- | --- | --- |
| Low closing speed | Free developmental turns for opponents | Engines assemble unopposed | Radiant Crusade flips this pole (the Order's aggressive archetype); Dawnbringer/Colossus close games |
| Weak card advantage | Answers run out in long games | Out-draw her; hand attack strips the wall's fuel | Sunlit Courier (paid draw), Chronicle of Shields, Sunburst — mitigation at real costs |
| Ground-locked defense | Flying bypasses the Guard line | Air pressure; evasion | Bulwark of Thorns (Guard+Reach), Thornwhip equipment, Radiant Colossus wall — Reach exists as an investment, not a default |

---

## 8. The ten preconstructed decks

Deck construction rules are unchanged (40 cards, ≤3 copies, ≤1 legendary, ≥24
domain cards, ≤16 neutral). Each Sovereign's pair shares domain identity but
executes a genuinely different plan.

### 8.1 A — Cinder Vanguard (aureth · Aggro)

- **Philosophy:** land early bodies, win combats with tricks, feed kills into the
  Echo engines, close with burn and the Wrath.
- **Intended length:** short — decisive by turn 8–12.
- **Primary win:** Sovereign damage from a board the opponent cannot profitably
  block. **Secondary:** Bloodshed-grown champions outmuscle a late stabilization.
- **Core cards:** Warfront Recruit, Vanguard Skirmisher, Dawnblade Duelist, Ashen
  Herald, Aureth's Champion, Warcry Omen, Sudden Fury, Duelist's Edge, Banner of
  Conquest, Rite of Escalation.
- **Key synergies:** Herald/Banner convert attacks and deaths into the 4-Echo
  Wrath; combat tricks turn blocks into loses-loses; deathtouch forces bad blocks.
- **Early:** curve out 1–2 drops, attack from turn 2, never chump.
- **Mid:** pump and trade up; Warlord turns every attack into a team buff.
- **Late:** if stalled, hold Echo for repeated Wraths and Rite of Escalation clocks.
- **Curve:** ~5×1E, ~19×2E, ~14×3E, ~3×4E, 2×5E, 1×6E.
- **Echo usage:** first priority is always the Wrath when lethal or near-lethal.
- **Matchup strengths:** slow starts, setup decks, wide-but-fragile boards.
- **Matchup weaknesses:** Guard+heal walls (Luminara), early mass removal, hand
  disruption.
- **Skill requirements:** combat math, reading removal windows, knowing when to
  hold tricks vs. extend.
- **Play pattern:** attack every turn; spend tricks on their turn; count to 27.

### 8.2 B — Ashen Warhost (aureth · Midrange combat)

- **Philosophy:** the Dominion's household guard — equipment-champions, arena
  Echo engines and anthem temples grind the midgame into an unstoppable column.
- **Intended length:** medium — win turns 8–14.
- **Primary win:** bigger trample creatures the opponent cannot answer 1-for-1.
  **Secondary:** Koreth + the Wrath as reach over a stalled board.
- **Core cards:** Runeguard Champion, Cinderpelt Ravager, Warlord of the Crimson
  Host, Siege Titan, Koreth, Blade of the Ashen Crown, Aegis of the Ninth Legion,
  Arena of Endless War, Sanctum of the Ashen Crown, Oath of Ruin.
- **Key synergies:** equipment on Ward champions; Arena + kills → Echo → Wrath;
  Oath of Ruin + Sanctum stack permanent attack growth.
- **Early:** deploy the Hall of Dueling / Bazaar, defend with Zealots.
- **Mid:** equip a champion, force trades with trample, answer threats with Smite.
- **Late:** titans + anthem — this is the Flame deck that *wants* the late game.
- **Curve:** 2×1E, 5×2E, 10×3E, 12×4E, 2×5E, 4×6E, 2×7E, 1×8E.
- **Echo usage:** Arena-fed Wraths mid-combat to break blocking math.
- **Matchup strengths:** other midrange boards, single large threats.
- **Matchup weaknesses:** true control (counters), go-wide swarms pre-anthem.
- **Skill requirements:** equipment positioning, trade sequencing, tempo of anthems.
- **Play pattern:** wall early, equip the champion, then attack with the whole
  host every turn while the Arena pays for the Wrath.

### 8.3 C — Verdant Swarm (sylvara · Go-wide)

- **Philosophy:** cover the board in bodies, grow them, then overrun in one turn.
- **Intended length:** medium — decisive turns 8–14.
- **Primary win:** mass attack with anthem + Trample (the Verdant Awakening turn).
  **Secondary:** attrition by recursion of token generators.
- **Core cards:** Sunpetal Faerie, Whispering Dryad, Mossborn Elk, Spore Colonist,
  Bloomburst, Verdant Warden, Worldtree Sanctuary, Totem of the Wild Herd.
- **Key synergies:** token generators × anthems; passive growth on every 3+ summon;
  Banner-style Echo from Grove of Beginnings when wide.
- **Early:** spam bodies; Brambleling/Bulwark walls buy a turn if needed.
- **Mid:** land an anthem (Totem/Shrine/Worldtree) and keep the body count ≥5.
- **Late:** Awakening with Trample over chump blocks; Alpha of the Wild Pack
  upgrades the beast tokens.
- **Curve:** 5×1E, ~10×2E, ~9×3E, ~5×4E, ~4×5E, 2×7E.
- **Echo usage:** hold 4 for the Awakening alpha strike.
- **Matchup strengths:** control (one answer per body), big-creature decks
  (chump + count), attrition boards.
- **Matchup weaknesses:** sweepers, wide-agnostic removal, early Guard walls
  before anthems land.
- **Skill requirements:** when to extend vs hold back, anthem sequencing, alpha
  math with Trample.
- **Play pattern:** bodies, anthem, overrun.

### 8.4 D — Titanwood (sylvara · Ramp and titans)

- **Philosophy:** plant the engines, armor the investment, and let the largest
  creatures in the set end the game.
- **Intended length:** long — win turns 10–16.
- **Primary win:** unanswered Titans. **Secondary:** growth-stacked mid bodies
  (Nurturer + Heart of the Ancient Forest) simply out-stat the board.
- **Core cards:** Wildseed Nurturer, Heart of the Ancient Forest, Grove Nymph,
  Elderfang Bear, Sunbloom Avatar, Elder Treant, Worldseed Colossus, Ylva,
  Living Barkwrap, Verdant Judgement, Snapping Vines.
- **Key synergies:** Nurturer + Heart = every summon grows; Barkwrap makes a
  titan removal-resistant; Wild Growth compounds the passive.
- **Early:** Nurturer + ramp bodies; survive with Brambleling.
- **Mid:** land Titans under Barkwrap/buffs; Judgment answers the worst threat.
- **Late:** unanswerable 8/9 with heal attached; Guardian Grove refills the hand.
- **Curve:** 3×1E, 8×2E, 8×3E, 11×4E, 1×5E, 2×6E, 4×7E, 1×8E.
- **Echo usage:** Awakening as a surprise Trample swing from a 2-body board.
- **Matchup strengths:** aggro that runs out of gas, midrange boards.
- **Matchup weaknesses:** removal-dense control, dedicated swarm mirrors.
- **Skill requirements:** sequencing growth before bodies; when to Judgment.
- **Play pattern:** engine, titan, armor, swing.

### 8.5 E — Umbral Mound (morvath · Sacrifice engine)

- **Philosophy:** bodies are currency. Sacrifice outlets convert them into Echoes;
  the toll and the Veil convert Echoes back into bodies on the battlefield. The
  loop compounds while the opponent's resources only shrink.
- **Intended length:** long — engine parity by turn 8, inevitability after.
- **Primary win:** recursion outlasting removal. **Secondary:** drain + Wailing
  Specter-style pressure on a resource-starved opponent.
- **Core cards:** Grave Sparrow, Gravebound Acolyte, Bonecaller, Bone Altar, Blood
  Tithe, Dark Harvest, Undying Legionnaire, Carrion Scavenger, Tomb Colossus,
  Rite of Second Death, Sepulcher Gateway, Thane of the Last Silence.
- **Key synergies:** Altar/Tithe sacrifice → Echo + toll → Beyond the Veil → the
  same body returns; Acolyte loops 1-cost returns; Urn converts deaths into cards.
- **Early:** cheap bodies + one outlet; trade blockers happily (deaths pay).
- **Mid:** harvest every turn to power a reanimation per two turns.
- **Late:** Thane removes the last blocker; Colossus chains value.
- **Curve:** 3×1E, ~11×2E, ~10×3E, ~5×4E, ~6×5E, 2×6E, 2×7E.
- **Echo usage:** the engine *is* the deck: 4 Echoes → best corpse (≤4 cost) to battlefield.
- **Matchup strengths:** removal-heavy control (value recursion), aggro that
  trades, long games.
- **Matchup weaknesses:** graveyard hate (Funeral Light/Void Catalogue), racing
  decks that never trade, out-sustaining heal.
- **Skill requirements:** harvest timing (cap awareness), sacrifice sequencing,
  when to spend Echoes on the Veil vs. hold.
- **Play pattern:** feed the altar, ring the toll, raise the dead.

### 8.6 F — Veil of Silence (morvath · Attrition control)

- **Philosophy:** answer everything, out-value everything; the discard pile is
  a hand and the opponent's board is a schedule of future removal targets.
- **Intended length:** long — controlled throughout.
- **Primary win:** the opponent has no threats left while recursion supplies
  bodies forever. **Secondary:** Thane/Soulgorge close a locked game.
- **Core cards:** Shadow Bolt, Death's Grasp, Withering Grasp, Sudden Reaping,
  Rite of the Long Night, Necrotic Ooze, Soulgorge Revenant, Soul Archivist,
  Restless Memories, Bonecaller, Undying Legionnaire, Rite of Second Death,
  Dark Harvest.
- **Key synergies:** removal + "destroy damaged" chains; Ossuary debuffs enable
  Reaping; every answered threat pays the toll; recursion replaces spent answers.
- **Early:** cheap deathtouch walls; Shadow Bolt the first real threat.
- **Mid:** -2/-2 + Reaping two-for-ones; Long Night resets a wide board.
- **Late:** Colossus + Second Death replay the war; Herald draws refuel.
- **Curve:** 2×1E, ~9×2E, ~12×3E, ~5×4E, ~5×5E, 2×6E, 1×7E.
- **Echo usage:** Veil reanimations of the *answer* bodies (deathtouch walls) and
  Revenant for life.
- **Matchup strengths:** creature decks of any speed (removal density), midrange.
- **Matchup weaknesses:** grave hate, permanent engines (no way to remove a
  temple), out-sustaining heal (closing speed).
- **Skill requirements:** removal sequencing, damage-marking math, mirror resource
  wars.
- **Play pattern:** answer, answer, answer; then raise the answers again.

### 8.7 G — Conclave Scribes (zephyrion · Spell tempo)

- **Philosophy:** cast cheap spells, grow the casters, draw the deck, fly over.
- **Intended length:** medium — tempo wins turns 8–14.
- **Primary win:** spell-grown fliers (Acolyte, Archivist, Nebula) plus a card
  engine the opponent cannot match. **Secondary:** Ward-wall + fatigue.
- **Core cards:** Starlit Acolyte, Astral Lore, Void Scribe, Starfall Oracle,
  Nebula Weaver, Conclave's Insight, Astral Familiar, Runebound Sentinel.
- **Key synergies:** every Miracle → Echo (passive) + +1/+1 (Acolyte) + temp
  Essence (Oracle): spells are the win-con, bodies the scoreboard.
- **Early:** Lore/cantrip into a Guardian wall; Familiar banks Echo.
- **Mid:** cast 2 spells/turn, grow fliers, Refute the key sweep.
- **Late:** Insight refuels; Void Catalogue unwrites opposing graveyards.
- **Curve:** ~6×1E, ~12×2E, ~9×3E, ~5×4E, ~3×5E, ~3×6E+, 1×8E.
- **Echo usage:** Insight as early as turn 3–4 — the earliest power online of
  any Sovereign.
- **Matchup strengths:** slow decks, single-threat boards, graveyard decks.
- **Matchup weaknesses:** fast wide aggro (answers are 1-for-1), hand pressure.
- **Skill requirements:** spell sequencing, counter timing, when to hold Essence
  open.
- **Play pattern:** cast, grow, fly, refill.

### 8.8 H — Starbound Wardens (zephyrion · Tempo control)

- **Philosophy:** no threat resolves and no threat sticks; Ward bodies hold the
  ground while flying finishers end it.
- **Intended length:** medium-long — lock by turn 10.
- **Primary win:** protected fliers (Celestial Watcher, Echo of Eternity) over a
  counter-held game. **Secondary:** card-difference fatigue.
- **Core cards:** Conclave Decree, Refute the Void, Temporal Rift, Time Slip,
  Unraveling, Aetherbound Leviathan, Celestial Watcher, Stellar Nexus, Hall of
  Echoes, Celestial Wisdom, Scrollkeeper, Void Catalogue.
- **Key synergies:** Nexus grants team Ward (protects the win-con); bounce +
  counters tax the opponent's whole turn; Void Catalogue deletes recursion.
- **Early:** Scrollkeeper/Leviathan bodies; hold 2 Essence for Refute.
- **Mid:** counter the anthem, bounce the attacker, untap into Ward walls.
- **Late:** Echo of Eternity draws + Echoes forever; Decree protects the endgame.
- **Curve:** ~5×1E, ~10×2E, ~7×3E, ~8×4E, ~3×5E, ~5×6E, 1×8E.
- **Echo usage:** Hall of Echoes trickle → Insight whenever the hand thins.
- **Matchup strengths:** expensive decks (big threats get countered), recursion
  decks (Void Catalogue), one-threat boards.
- **Matchup weaknesses:** cheap wide floods, discard pressure, permanent engines
  they cannot remove.
- **Skill requirements:** stack discipline, what to counter, when to switch to
  the clock.
- **Play pattern:** deny, stabilize, fly.

### 8.9 I — Dawn Bastion (luminara · Defense)

- **Philosophy:** the wall is the win condition — nothing gets through, Health
  climbs, and the late game belongs to the Order.
- **Intended length:** long — locked by 10, closed 12–18.
- **Primary win:** armored vigilant lifelink finishers (Dawnbringer, Colossus,
  Lumen) once resources are exhausted. **Secondary:** out-heal into a chip-race
  the opponent cannot win.
- **Core cards:** Oathbound Sentinel, Bulwark of Thorns, Aegis Champion, Radiant
  Cleric, Benediction, Wellspring of Dawn, Judgment of Dawn, Radiant Bastion,
  Cathedral of First Light, Chronicle of Shields, Sunward Avenger, Lumen.
- **Key synergies:** Guard line + Bastion + heal = unbreakable midgame; Judgment
  removes the one attacker that matters; Funeral Light deletes opposing
  recursion; Chronicle converts blocking into cards.
- **Early:** wall up 1/4s; heal the chip damage.
- **Mid:** land anthems; Ward the key body; Judgment the big attacker.
- **Late:** Colossus + Lumen under Aegis; the race is unwinnable for them.
- **Curve:** 1×1E, ~8×2E, ~14×3E, ~9×4E, ~4×5E, 1×7E, 1×8E.
- **Echo usage:** the Bastion is the panic button on the turn of a big alpha
  strike (Guard redirect + heal).
- **Matchup strengths:** creature aggro (Flame especially), chip-attrition.
- **Matchup weaknesses:** flying pressure, stack control, out-drawn in the very
  long game.
- **Skill requirements:** block discipline, Bastion timing, Judgment targeting.
- **Play pattern:** stand, heal, wait, swing with the garrison.

### 8.10 J — Radiant Crusade (luminara · Knight tempo)

- **Philosophy:** the Order's *other* face — the morning watch takes the field:
  cheap armored knights, paid-for cards, oath-locked formations.
- **Intended length:** medium — turns 8–14.
- **Primary win:** an anthem-backed knight formation that attacks every turn
  (vigilance means the wall never opens). **Secondary:** lifelink outraces
  the counter-attack.
- **Core cards:** Sunlit Courier, Lightbound Knight, Aegis Champion, Dawnguard
  Paladin, Choir of Light, Banner of the Order, Hall of Oaths, Vanguard of the
  Order, Dawnbringer Paladin, Sunward Avenger, Judgment of Dawn.
- **Key synergies:** Courier refuels the weakness; Oaths make every body a
  Guard; Banner + Choir compound; lifelink sustains the attack posture.
- **Early:** curve knights; Courier on 2 with 1 spare Essence.
- **Mid:** land Banner/Oaths; attack with vigilance bodies.
- **Late:** Sunward Avenger grows every block; Colossus seals.
- **Curve:** 0×1E, ~14×2E, ~12×3E, ~8×4E, ~5×5E+, 1×7E.
- **Echo usage:** Bastion only when the alpha strike comes *through* the wall.
- **Matchup strengths:** slow decks, fragile boards, races (lifelink).
- **Matchup weaknesses:** true sweeps, wide swarm mirrors, stack control.
- **Skill requirements:** attack/block math under Guard forcing; anthem timing.
- **Play pattern:** deploy, bless, advance, keep the line while attacking.

---

## 9. Card pool audit verdicts (all 189 cards)

Verdicts: **keep** (unchanged), **rebalance** (numbers only), **rework**
(mechanics changed), **replace** (new card on the same ID). ID stability keeps
decks, tests and reports diff-able. "Role" is the intended strategic role;
archetype tags: A–J refer to §8 decks.

### 9.1 Dominion of Flame (36)

| Card | Verdict | Role / note |
| --- | --- | --- |
| WAR-C01 Warfront Recruit | keep | vanilla 1-drop beater (A) |
| WAR-C02 Vanguard Skirmisher | keep | Haste tempo opener (A) |
| WAR-C03 Bulwark Zealot | keep | early Guard — aggro mirror defense (A/B) |
| WAR-C04 Dawnblade Duelist | keep | First Strike trade-winner (A) |
| WAR-C05 Aureth's Champion | keep | grows on attack; combat identity (A) |
| WAR-C06 Warshriek Harrier | keep | evasion pressure (A) |
| WAR-C07 Venomfang Marauder | keep | deathtouch trade-up (A) |
| WAR-C08 Ember Martyr | keep | reach insurance — punishes removal (A) |
| WAR-C09 Shieldline Sentinel | keep | vigilant mid body (A/B) |
| WAR-C10 Runeguard Champion | keep | Ward champion — equipment carrier (B) |
| WAR-C12 Ashen Herald | keep | Echo battery on a body (A) |
| WAR-C13 Bloodbound Colossus | **rework** | 5E 4/5 Trample; kill-in-combat now deals **2 damage to the opposing Sovereign** (was: gain 1 Echo — space now owned by the Bloodshed passive); aggro payoff (A/B) |
| WAR-C14 Warlord of the Crimson Host | keep | combat lord (A/B) |
| WAR-C15 Siege Titan | keep | honest top-end (B) |
| WAR-C16 Koreth, Avatar of War | keep | legendary finisher with reach (B) |
| FLM-C17 Cinderpelt Ravager | keep | 4E trample mid body (A/B) |
| WAR-T01 Warfront Bazaar | keep | tempo engine (B) |
| WAR-T02 Hall of Dueling | keep | repeatable combat trick (A) |
| WAR-T03 Arena of Endless War | keep | kill→Echo engine (B) |
| WAR-T04 Sanctum of the Ashen Crown | keep | permanent anthem (B) |
| WAR-R01 Banner of Conquest | keep | 2-attacker Echo engine (A) |
| WAR-R02 Blade of the Ashen Crown | keep | equipment pump (B) |
| WAR-R03 Aegis of the Ninth Legion | keep | Ward equipment — weakness mitigation (B) |
| WAR-M01 Warcry Omen | keep | cheap combat trick (A) |
| WAR-M02 Smite the Weak | keep | capped spot removal (B) |
| WAR-M03 Ashen Retribution | keep | flexible burn (A) |
| WAR-M05 Rally the Hosts | keep | the one draw card — weakness by design (A/B) |
| FLM-M06 Cinder Storm | keep | mini-sweep vs swarm (A tech) |
| WAR-I02 Sudden Wrath → **Duelist's Edge** | **rework** | 2E Intervention: target creature gets **+2 Attack and gains First Strike until Dawn** — was a text-identical duplicate of Warcry Omen; now the trade-flipping combat trick (A) |
| WAR-I03 Warpath Ambush | keep | combat interaction (A/B) |
| WAR-I04 Deny the Unworthy | keep | Flame's counterplay tool vs sweepers (B tech) |
| WAR-I05 Sudden Fury | keep | big combat trick (A) |
| WAR-RS01 Rite of Escalation | keep | burn clock (A) |
| WAR-RS02 Eternal Forge | keep | board rebuild after sweeps — weakness mitigation at cost (B tech) |
| WAR-RS03 Oath of Ruin | keep | permanent anthem ritual (B) |
| WAR-RS04 Blood Pact Sigil | keep | burst Echo (A tech) |

### 9.2 Wilds of the Eternal (36)

| Card | Verdict | Role / note |
| --- | --- | --- |
| NAT-C01 Sunpetal Faerie | keep | 1-drop flying chip (C) |
| NAT-C02 Whispering Dryad | keep | body + token (C) |
| NAT-C04 Wildseed Nurturer | keep | growth engine (C/D) |
| NAT-C05 Stormcaller Sylph | keep | flying body (C) |
| NAT-C06 Verdant Warden | keep | spread +1/+1s (C/D) |
| NAT-C07 Brambleling | keep | cheap Guard — early weakness mitigation (C/D) |
| NAT-C08 Elderfang Bear | keep | honest mid body (D) |
| NAT-C10 Alpha of the Wild Pack | keep | Beast lord (C) |
| NAT-C11 Elder Treant | keep | 7/8 Guard+Reach — anti-air wall (D) |
| NAT-C12 Sunbloom Avatar | keep | vigilant trample (D) |
| NAT-C13 Worldseed Colossus | keep | 8/9 top-end + heal (D) |
| NAT-C14 Grove Nymph | keep | tempo ramp (D) |
| NAT-C15 Wildsong Herald | keep | body + card (C) |
| NAT-C16 Ylva, Avatar of the Wild | keep | legendary token bomb (D) |
| WLD-C17 Mossborn Elk | keep | 3/2 for 2 (C/D) |
| WLD-C18 Spore Colonist | keep | 2 bodies + 2 tokens (C) |
| NAT-T01 Heart of the Ancient Forest | keep | growth engine (D) |
| NAT-T02 Grove of Beginnings | keep | wide→Echo (C) |
| NAT-T03 Verdant Shrine | keep | repeatable pump (C) |
| NAT-T04 Worldtree Sanctuary | keep | the big anthem (C/D) |
| NAT-R01 Totem of the Wild Herd | keep | Beast anthem (C) |
| NAT-R02 Thornwhip | keep | Reach equipment — anti-air tech (D) |
| NAT-R03 Living Barkwrap | keep | +3 HP armor for titans (D) |
| NAT-M01 Wild Growth | keep | permanent growth (D) |
| NAT-M02 Bloomburst | **rebalance** | 4E → **2E** (two 1/1 Spirits were priced as a finisher and read as filler); now a real swarm card (C) |
| NAT-M03 Verdant Judgement | keep | the one hard removal — inefficient by design (D) |
| WLD-M06 Overgrowth | keep | permanent toughness (D) |
| WLD-M07 Renewing Rain | keep | heal + team growth (C/D) |
| NAT-I01 Nature's Ward | keep | stat trick (C) |
| NAT-I02 Snapping Vines | keep | defensive removal (C/D) |
| NAT-I03 Pack Ambush | keep | flash blocker — ambush identity (C) |
| WLD-I05 Bramble Snare | keep | attack negation (C/D) |
| NAT-RS01 Seed of Ages | keep | delayed 5/5 (C) |
| NAT-RS02 Rite of Renewal | keep | delayed heal (D) |
| NAT-RS03 Guardian Grove | keep | draw engine (D) |
| NAT-RS04 Harvest Rite | keep | delayed draw (C/D) |

### 9.3 The Umbral Court (36)

| Card | Verdict | Role / note |
| --- | --- | --- |
| DEA-C01 Grave Sparrow | keep | Echo battery + fodder (E) |
| DEA-C02 Gravebound Acolyte | keep | recursion chain (E) |
| DEA-C03 Rotting Shambler | keep | honest body (E/F) |
| DEA-C04 Necrotic Ooze | keep | deathtouch wall (E/F) |
| DEA-C05 Wailing Specter | keep | evasive hand attack (E/F) |
| DEA-C06 Carrion Scavenger | keep | grows on deaths (E) |
| DEA-C07 Lich's Herald | keep | death-draw (F) |
| DEA-C08 Soulgorge Revenant | keep | deathtouch+lifelink stabilizer (E/F) |
| DEA-C09 Undying Legionnaire | keep | self-recursion (E) |
| DEA-C10 Tomb Colossus | keep | value on a body (F) |
| DEA-C11 Reaper of Souls → **Soul Archivist** | **rework** | 5E 4/5; once per turn, when an opposing creature is destroyed, **you may pay 1 Essence to draw a card** (was: gain 1 Echo — a third redundant Echo battery); converts the death-economy into the faction's missing card advantage (F) |
| DEA-C12 Charnel Wyrm | keep | combat Echo harvest (E) |
| DEA-C13 Bonecaller | keep | recursion engine (E/F) |
| DEA-C14 Ashborn Reaper | keep | deathtouch + Echo on death (E) |
| DEA-C15 Doomsayer | keep | hand attack on a body (E) |
| DEA-C16 Thane of the Last Silence | keep | legendary removal-on-legs (E/F) |
| DEA-T01 Crypt of Echoing Souls | **rebalance** | 5E → **4E** (worst performer in the set: a do-nothing-on-entry temple priced above the engine curve) (E) |
| DEA-T02 Bone Altar | keep | the sacrifice outlet (E) |
| DEA-T03 Ossuary of Names | keep | repeatable debuff (F) |
| DEA-T04 Sepulcher Gateway | keep | reanimation engine (E/F) |
| DEA-R01 Urn of Ashes | keep | death→cards (E) |
| DEA-R02 Grave Shroud | keep | toughness equipment (F) |
| DEA-R03 Soul Chain | keep | combat Echo equipment (E) |
| DEA-M01 Shadow Bolt | keep | cheap removal (F) |
| DEA-M02 Restless Memories | keep | recursion-to-hand (F) |
| DEA-M03 Death's Grasp | keep | hard removal (F) |
| DEA-M04 Dark Harvest | keep | sacrifice → Echo + heal (E) |
| DEA-M05 Siphon Vitality | keep | drain (F) |
| DEA-I01 Withering Grasp | keep | stat removal (F) |
| DEA-I03 Sudden Reaping | keep | finish-damaged removal (F) |
| DEA-I04 Grasp Beyond Death | keep | combat removal (F) |
| UMB-I05 Blood Tithe | keep | 1E sacrifice outlet (E) |
| DEA-RS01 Rite of the Forgotten | keep | filter engine (F) |
| DEA-RS02 Rite of Second Death | keep | reanimation (E/F) |
| DEA-RS03 Rite of the Long Night | keep | the sweep (F) |
| DEA-RS04 Bloodmoon Chronicle | keep | Echo→cards (E) |

### 9.4 The Astral Conclave (36)

| Card | Verdict | Role / note |
| --- | --- | --- |
| AST-C01 Starlit Acolyte | keep | spell-grower (G) |
| AST-C02 Void Scribe | keep | loot body (G/H) |
| AST-C03 Astral Familiar | keep | Echo battery (G) |
| AST-C04 Runebound Sentinel | keep | Guard + block-Echo wall (G) |
| AST-C05 Echo Conduit | keep | body + Echo (G) |
| AST-C06 Starfall Oracle | keep | spell-tempo engine (G) |
| AST-C07 Nebula Weaver | keep | flying body (G/H) |
| AST-C08 Conclave Archivist | keep | spell-grower (G) |
| AST-C09 Constellation Serpent | keep | Echo-grower (G) |
| AST-C10 Aetherbound Leviathan | **rebalance** | 6/6 → **6/7** (Ward 2 body priced at baseline was a weak finisher; deck H needed a real closer) |
| AST-C11 Scrollkeeper of the Conclave | keep | draw body (G/H) |
| AST-C12 Echo of Eternity | keep | legendary engine finisher (H) |
| AST-C13 Fatespinner | keep | battery + tempo (G/H) |
| AST-C14 Celestial Watcher | **rebalance** | 4/6 → **5/6** (same reasoning; flying vigilance closer) |
| AST-C15 Starweaver Matriarch | keep | Echo burst body (H) |
| AST-C16 Arcane Titan | keep | value finisher (G/H) |
| AST-T01 Conclave Spire | keep | spell→cards engine (G) |
| AST-T02 Hall of Echoes | keep | Creation Echo (G/H) |
| AST-T03 Observatory of Fates | keep | loot engine (G) |
| AST-T04 Stellar Nexus | keep | team Ward anthem (G/H) |
| AST-R01 Starlight Prism | keep | spell→temp Essence (G) |
| AST-R02 Runed Staff | keep | Ward equipment (H) |
| AST-R03 Orb of Foreknowledge | keep | draw engine (G/H) |
| AST-M01 Astral Lore | keep | cantrip (G) |
| AST-M02 Time Slip | keep | bounce (G/H) |
| AST-M03 Arcane Torrent → **Void Catalogue** | **replace** | 2E Miracle: **exile up to 2 creature cards from the opposing player's discard pile** (was: gain 2 Echoes — the ninth Echo generator in a saturated faction); the Conclave's grave-unwriting counterplay tool (G/H tech) |
| AST-M04 Celestial Wisdom | keep | big draw (H) |
| AST-M05 Surge of Insight | keep | cantrip + tempo (G) |
| AST-I01 Refute the Void | keep | cheap counter (G) |
| AST-I02 Conclave Decree | keep | hard counter (H) |
| AST-I03 Phase Shield | keep | Ward trick (G/H) |
| AST-I04 Temporal Rift | keep | combat bounce (G/H) |
| AST-RS01 Cartographer's Rite | keep | delayed draw (G) |
| AST-RS02 Stellar Convergence | keep | counter→value engine (H) |
| AST-RS03 Rite of Sealed Tomes | keep | temp-Essence burst (G) |
| AST-RS04 The Endless Cycle | keep | delayed big draw (H) |

### 9.5 The Radiant Order (36)

| Card | Verdict | Role / note |
| --- | --- | --- |
| RAD-C01 Dawn Acolyte | keep | heal opener (I) |
| RAD-C02 Sunlit Courier | keep | paid draw — weakness mitigation at cost (J) |
| RAD-C03 Oathbound Sentinel | keep | 1/4 Guard wall (I) |
| RAD-C04 Radiant Cleric | keep | heal body (I) |
| RAD-C05 Lightbound Knight | keep | grows when blocking (I/J) |
| RAD-C06 Aegis Champion | keep | Ward mid body (I/J) |
| RAD-C07 Choir of Light | keep | anthem body (J) |
| RAD-C08 Sunlit Healer | keep | trickle heal (I) |
| RAD-C09 Vanguard of the Order | keep | Guard+Vigilance anchor (I/J) |
| RAD-C10 Dawnbringer Paladin | keep | vigilant lifelink (I/J) |
| RAD-C11 Sunward Avenger | keep | grows on block (J) |
| RAD-C12 Radiant Colossus | keep | 6/8 Guard closer (I/J) |
| RAD-C16 Lumen, Avatar of Dawn | keep | legendary finisher + heal (I) |
| WAR-C11 Dawnguard Paladin | keep | lifelink mid (J) |
| NAT-C09 Luminous Warden | keep | lifelink wall (J) |
| NAT-C03 Bulwark of Thorns | keep | Guard+Reach — the anti-air investment (I/J) |
| RAD-T01 Sanctuary of Dawn | keep | trickle heal (I) |
| RAD-T02 Bastion Chapel | keep | repeatable protection (I/J) |
| RAD-T03 Hall of Oaths | keep | Guard granting (I/J) |
| RAD-T04 Cathedral of the First Light | keep | Vigilance anthem (I) |
| RAD-R01 Dawnfire Censer → **Dawnfire Aegis** | **rework** | 2E Relic; **1 Essence, exhaust: target creature you control gains Ward 1 until Dawn** (was: passive heal trigger — heal #10 in the most heal-saturated domain); active protection tool (I/J) |
| RAD-R02 Aegis Plate | keep | Guard equipment (I) |
| RAD-R03 Banner of the Order | keep | Knight/Cleric anthem (J) |
| RAD-M01 Blessing of Light | keep | Guard trick (I/J) |
| RAD-M02 Judgment of Dawn | keep | destroy attacker — the defensive removal (I/J) |
| RAD-M03 Sunburst | keep | heal + draw (I) |
| WAR-M04 Benediction | keep | cheap heal (I) |
| NAT-M05 Wellspring of Dawn | keep | mid heal (I) |
| RAD-I01 Guardian's Resolve | keep | combat trick (I/J) |
| RAD-I02 Righteous Shield | keep | Guard+Ward trick (I/J) |
| RAD-I03 Purifying Light → **Funeral Light** | **rework** | 2E Intervention: **exile up to 2 creature cards from the opposing player's discard pile, then heal 2** (was: heal 3 — the redundant heal); the Order's sanctification counterplay to recursion (I) |
| WAR-I01 Aegis of Light | keep | combat trick (J) |
| RAD-RS01 Rite of the Vigil | keep | team toughness ritual (I) |
| RAD-RS02 Rite of Consecration | keep | heal ritual (I) |
| RAD-RS03 Chronicle of Shields | keep | blocking → cards (I/J) |
| RAD-RS04 Dawnstar Beacon | keep | anthem ritual (J) |

### 9.6 Neutral (9)

| Card | Verdict | Role / note |
| --- | --- | --- |
| NEU-C01 Wayfarer Guide | keep | honest 2-drop for any deck |
| NEU-C02 Hedge Knight | keep | honest 4-drop (J) |
| NEU-C03 Gilded Champion | keep | big Ward body |
| NEU-T01 Crossroads Shrine | keep | Haste-gifting utility |
| NEU-R01 Lucky Coin | keep | tempo utility |
| NEU-R02 Traveler's Talisman | keep | cheap equipment |
| NEU-M01 Purge the Profane | keep | the neutral permanent removal (tech vs engines) |
| NEU-I01 Unraveling | keep | the neutral counter (H) |
| NEU-RS01 Pilgrim's Vigil | keep | delayed heal for control mirrors |

### 9.7 Design documentation for the changed cards

**Duelist's Edge (WAR-I02, rework)** — Flame Intervention, 2 Essence. Target
creature gets +2 Attack and gains First Strike until Dawn. *Mechanical effect:*
buff atk 2 + grantKw firstStrike (until Dawn). *Strategic role:* the trade-flipper
— First Strike converts a losing block into a kill. *Archetype:* A (aggressive
tricks). *Counterplay:* respond with removal before damage, bounce the buffed
attacker, heal. *Balance:* strictly a combat trick — no card advantage, no
tempo; loses all value when the opponent simply takes the damage.

**Bloodbound Colossus (WAR-C13, rework)** — Flame creature, 5 Essence, 4/5,
Trample. When this creature destroys another creature in combat, deal 2 damage to
the opposing Sovereign. *Role:* the snowball punisher — every profitable combat
pushes the clock. *Counterplay:* chump-block wide, remove before it connects,
heal. *Balance:* 4/5 + trample at 5E is below the 5/6 baseline; the trigger pays
the difference only when combats are won.

**Bloomburst (NAT-M02, rebalance)** — Wilds Miracle, now 2 Essence. Create two
1/1 Spirit creatures. *Balance:* 4E for two 1/1s was dead weight; at 2E it is a
real swarm enabler comparable to Whispering Dryad's rate.

**Soul Archivist (DEA-C11, rework)** — Umbral creature, 5 Essence, 4/5. Once per
turn, when an opposing creature is destroyed, you may pay 1 Essence to draw a
card. *Role:* the death-economy's card-draw arm; converts a redundant Echo battery
into card advantage that still requires deaths. *Counterplay:* stop killing
things; remove it (it has no protection). *Balance:* conditional draw behind a
5E 4/5 body with a real per-draw cost.

**Crypt of Echoing Souls (DEA-T01, rebalance)** — 5 → 4 Essence; effect
unchanged. *Balance:* the worst-performing card in the set (28.4% win-when-played)
was priced above its curve as a do-nothing-on-entry temple.

**Aetherbound Leviathan (AST-C10, rebalance)** — 6/6 → 6/7 with Ward 2. *Balance:*
6E baseline is 6/7; the previous version paid a full stat point for a keyword the
opponent could simply choose not to trigger.

**Celestial Watcher (AST-C14, rebalance)** — 4/6 → 5/6. *Balance:* same reasoning;
the pool's flying vigilance closer needed to actually close.

**Void Catalogue (AST-M03, replacement)** — Astral Miracle, 2 Essence. Exile up to
2 creature cards from the opposing player's discard pile. *Role:* the Conclave's
grave-unwriting — the counterplay tool against Morvath's recursion and any
Undying loop. *Counterplay:* it is a spell — counter it; or empty your own
graveyard before it matters. *Balance:* stone-cold blank vs decks without
graveyards — it is a sideboard-style tech card in the pool by design.

**Dawnfire Aegis (RAD-R01, rework)** — Radiant Relic, 2 Essence. 1 Essence, exhaust:
target creature you control gains Ward 1 until Dawn. *Role:* active protection —
the Order defends *things*, not just Health totals. *Counterplay:* it taxes only
targeted effects (damage sweeps and combat ignore it); exhaust limits it to one
save per turn. *Balance:* repeatable but slow; competes with Chapel for the
protection slot.

**Funeral Light (RAD-I03, rework)** — Radiant Intervention, 2 Essence. Exile up to
2 creature cards from the opposing player's discard pile, then heal 2. *Role:* sanctification
— the Order's answer to necromancy. *Counterplay:* counter it; play around it by
not depending on the graveyard when facing Radiant. *Balance:* modal but small;
the heal is a consolation when the graveyard is empty.

---

## 10. The mechanical ecosystem — new effect type

**`exileDiscard`** is the one addition to the shared effect vocabulary (no new
keywords; all existing effect types unchanged). Rationale: the pool has recursion
(Umbral, Undying loops) but zero graveyard interaction, which means the strongest
engine in the game had no counterplay and two rework slots were available in
heal/Echo-saturated domains. The effect is implemented once, in the shared
interpreter, and consumed as data by exactly three cards (Void Catalogue,
Funeral Light, plus the bot's awareness).

- **Rules definition:** "Exile up to N creature cards from the chosen player's
  discard pile" (who is fixed by the card — all three use the *opposing* player).
  Selection is deterministic and transparent: highest-Essence-cost creatures first
  (logged).
- **Timing:** resolves as part of the spell's resolution on the stack (Miracle:
  own Creation or any response window; Intervention: any response window).
- **Interactions:** follows the standard stack/priority rules; can be countered;
  exiled cards go to the exile zone and are visible through the existing reports.
  It never touches hands or battlefields.
- **Restrictions:** creature cards only (permanents/rituals are never recursion
  targets in this pool); "up to" — fewer cards exile fewer.
- **Counterplay:** counter the spell (Refute/Decree/Unraveling/Deny); bait it out
  early (it can only exile 2 per cast); as Morvath, harvest proactively (reanimate
  *before* the hate lands) or win with non-graveyard lines.
- **Example cards:** Void Catalogue (AST-M03), Funeral Light (RAD-I03).
- **Automated tests:** card-harness oracle (targets + count assertions), plus the
  standard play/reject/timing suites auto-discovered from the registry.

---

## 11. Card → Sovereign / archetype relationship map

Every card is tagged with its intended home in the verdict tables above (the
archetype column). The summary map:

| Sovereign | Deck | Core identity cards | Weakness-mitigation cards (deliberately costly) |
| --- | --- | --- | --- |
| Aureth | A Cinder Vanguard | C01/C02/C04/C12, M01/I02/I05, R01, RS01 | M05 (only draw), C03/C09 (early Guard), RS02 (post-sweep rebuild) |
| Aureth | B Ashen Warhost | C10/C17/C13/C14/C15/C16, T03/T04, R02/R03, RS03 | M05, M02, I04 (counter tech) |
| Sylvara | C Verdant Swarm | C01/C02/C17/C18, M02, I03, T03/T04, R01 | C07/I03/I01 (walls, flash, tricks — the only interaction) |
| Sylvara | D Titanwood | C04/C14/C08/C11/C12/C13/C16, T01/T04, R03, M01 | M03 (the one removal), RS03 (draw), RS02/M07 (heal) |
| Morvath | E Umbral Mound | C01/C02/C13, T02, I05, M04, R01, C09/C10, RS02, T04 | C04/C08 (walls), C07 (draw on death) |
| Morvath | F Veil of Silence | M01/M03/I01/I03/RS03, T03, C11, C14, M02, RS02 | M05 (drain), C08 (lifelink), C05 (hand attack — attacks the *opponent's* weakness) |
| Zephyrion | G Conclave Scribes | C01/C03/C06/C07/C08, M01/M05, T01/T02, R01 | C04 (Guard wall), I01 (counter), M03 Void Catalogue (grave tech) |
| Zephyrion | H Starbound Wardens | I02/I04/M02, M04, C10/C12/C14, T02/T04, RS02 | NEU-I01 (second counter), M03 Void Catalogue, R02 (Ward equipment) |
| Luminara | I Dawn Bastion | C03/NAT-C03/C06/C09/C12/C16, T01/T02/T04, M02 | R01 Dawnfire Aegis (Ward protection), I03 Funeral Light (grave tech), RS03 (the only real draw), M03/WAR-M04 (heal) |
| Luminara | J Radiant Crusade | C02/C05/C06/C11/WAR-C11, R03, T03, M01/I02 | C02 Courier (paid draw), RS03 (blocking→cards), NAT-C09/C10 (lifelink sustain) |

## 12. Verification plan

1. Registry validation + full test suite (`npm test`) — all 296+ tests, including
   auto-discovered per-card and per-Sovereign coverage of every new/reworked card.
2. `npm run lint`, `npx tsc --noEmit`, `npm run build`.
3. `npm run simulate` — the 55-matchup matrix; acceptance bands: Sovereign win
   rates 45–55%, decks 45–55% (near-band 40–60 tolerated during iteration but
   not shipped), first-player ≤ 60%, no stalls, average length drifting from 20.8
   toward the 8–14 window.
4. `npm run report:coverage` / `npm run report:ai` — regenerated; every change is
   recorded in docs/BALANCE_CHANGELOG.md with the evidence that justified it.
