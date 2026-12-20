// ------------------------------------------------------------
// Shattered Realms lore database (data-only; no engine dependency)
//
// Cards reference regions, factions, species and characters by id instead of
// repeating lore strings. Every card has an entry in CARD_LORE; the registry
// merges these optional fields into CardDef and a content test validates every
// reference. See docs/SHATTERED_REALMS_WORLD_BIBLE.md for the prose.
// ------------------------------------------------------------

export type LoreDomain = 'flame' | 'wilds' | 'umbral' | 'astral' | 'radiant' | 'neutral';

export interface PlaneDef { id: string; name: string; summary: string }
export interface RegionDef { id: string; name: string; domain: LoreDomain; summary: string }
export interface FactionDef { id: string; name: string; domain: LoreDomain; summary: string }
export interface SpeciesDef { id: string; name: string; subtype?: string; summary: string }
export interface CharacterDef { id: string; name: string; domain: LoreDomain; title: string; summary: string }

/** optional metadata merged onto every CardDef */
export interface CardLore {
  plane: string;
  region: string;
  faction: string;
  species?: string;
  character?: string;
  /** illustration direction (art brief v1: subject, composition, key props) */
  art: string;
}

export const PLANE: PlaneDef = {
  id: 'shattered-realms',
  name: 'The Shattered Realms',
  summary:
    'A single plane broken by the Sundering. Its fragments drift apart but still share one sky, one history and one wound.',
};

export const REGIONS: RegionDef[] = [
  { id: 'cinderreach', name: 'The Cinderreach', domain: 'flame', summary: 'Volcanic kingdoms where magma channels feed the forge-roads.' },
  { id: 'emberforge', name: 'Emberforge Spires', domain: 'flame', summary: 'Forge cities stacked up the flanks of dormant calderas.' },
  { id: 'ashen-marches', name: 'The Ashen Marches', domain: 'flame', summary: 'Ash-choked battlefields where the clans settle every dispute.' },
  { id: 'ironcrag', name: 'Ironcrag Holds', domain: 'flame', summary: 'Mountain fortresses carved from black basalt.' },
  { id: 'verdant-deep', name: 'The Verdant Deep', domain: 'wilds', summary: 'Primeval forest older than the Sundering itself.' },
  { id: 'mirewood', name: 'Mirewood Basin', domain: 'wilds', summary: 'Vast wetlands of slow water and heavy fruit.' },
  { id: 'living-peaks', name: 'The Living Peaks', domain: 'wilds', summary: 'Mountains that breathe, root and slowly migrate.' },
  { id: 'thornmarch', name: 'The Thornmarch', domain: 'wilds', summary: 'Overgrown ruins of the old Concordance roads.' },
  { id: 'vael', name: 'Necropolis of Vael', domain: 'umbral', summary: 'A city of the dead that outlived its living.' },
  { id: 'hollowmere', name: 'Hollowmere Barrows', domain: 'umbral', summary: 'Buried kingdoms beneath a perpetual mist.' },
  { id: 'ossuary-spires', name: 'The Ossuary Spires', domain: 'umbral', summary: 'Bone fortresses raised from the war dead.' },
  { id: 'gravewind-vale', name: 'Gravewind Vale', domain: 'umbral', summary: 'A cursed valley and its ruined cathedral.' },
  { id: 'aurelian', name: 'Aurelian Observatories', domain: 'astral', summary: 'Celestial observatories tracking the broken sky.' },
  { id: 'the-drift', name: 'The Drift', domain: 'astral', summary: 'Floating cities held aloft by fractured stone.' },
  { id: 'folio-vaults', name: 'The Folio Vaults', domain: 'astral', summary: 'Arcane libraries and magical laboratories.' },
  { id: 'suspended-ruins', name: 'The Suspended Ruins', domain: 'astral', summary: 'Ruins hanging inside dimensional fractures.' },
  { id: 'dawnspire', name: 'Dawnspire', domain: 'radiant', summary: 'The fortified capital of the Order.' },
  { id: 'lantern-bridges', name: 'The Lantern Bridges', domain: 'radiant', summary: 'Monumental bridges lit across the chasms.' },
  { id: 'holdfast', name: 'Holdfast Sanctuary', domain: 'radiant', summary: 'Mountain sanctuary of the guardians.' },
  { id: 'first-light', name: 'The First Light Fields', domain: 'radiant', summary: 'Sacred battlefields and the temples built on them.' },
  { id: 'fault-roads', name: 'The Fault Roads', domain: 'neutral', summary: 'Trade roads that cross the fractures between domains.' },
  { id: 'cairnmarket', name: 'Cairnmarket', domain: 'neutral', summary: 'The free market where every domain sells and spies.' },
];

export const FACTIONS: FactionDef[] = [
  { id: 'ashen-crown', name: 'The Ashen Crown', domain: 'flame', summary: 'The ruling dynasty of the Cinderreach; Aureth’s house.' },
  { id: 'cinder-clans', name: 'The Cinder Clans', domain: 'flame', summary: 'Warrior clans bound by blood debts and forge oaths.' },
  { id: 'forgewrights', name: 'The Forgewrights', domain: 'flame', summary: 'Artificers who cast soldiers and weapons together.' },
  { id: 'ninth-legion', name: 'The Ninth Legion', domain: 'flame', summary: 'A turned legion of the old Concordance, now sworn to the Crown.' },
  { id: 'drakeblood', name: 'The Drakeblood Dynasties', domain: 'flame', summary: 'Dragon-blooded houses who keep the last broods.' },
  { id: 'redclaw', name: 'The Redclaw Packs', domain: 'wilds', summary: 'Beast clans of the Verdant Deep.' },
  { id: 'greenwardens', name: 'The Greenwardens', domain: 'wilds', summary: 'Ancient guardians of the forest’s oldest groves.' },
  { id: 'moss-circle', name: 'The Moss Circle', domain: 'wilds', summary: 'Druids who speak for Sylvara.' },
  { id: 'stillwater', name: 'The Stillwater Tribes', domain: 'wilds', summary: 'Symbiotic tribes of the Mirewood.' },
  { id: 'last-silence', name: 'The Court of the Last Silence', domain: 'umbral', summary: 'Spectral nobility ruled by Morvath.' },
  { id: 'gravekeepers', name: 'The Gravekeepers', domain: 'umbral', summary: 'Wardens of the Necropolis who never sleep.' },
  { id: 'second-death', name: 'The Cult of the Second Death', domain: 'umbral', summary: 'Death cultists who sell final endings.' },
  { id: 'unburied', name: 'The Unburied Legion', domain: 'umbral', summary: 'Undead soldiers of the old wars.' },
  { id: 'starbound', name: 'The Starbound Sages', domain: 'astral', summary: 'Scholar-mages who steer the Conclave; Zephyrion’s circle.' },
  { id: 'folio-archivists', name: 'The Folio Archivists', domain: 'astral', summary: 'Keepers of the Vaults and their forbidden indices.' },
  { id: 'aether-wrights', name: 'The Aether-Wrights', domain: 'astral', summary: 'Builders of magical constructs and conduits.' },
  { id: 'celestial-host', name: 'The Celestial Host', domain: 'astral', summary: 'Star-born beings who answer to the Conclave.' },
  { id: 'order-of-dawn', name: 'The Order of the Dawn', domain: 'radiant', summary: 'Knightly order sworn to Luminara.' },
  { id: 'lantern-clergy', name: 'The Lantern Clergy', domain: 'radiant', summary: 'Clerics who keep the bridge-lights burning.' },
  { id: 'seraphic-host', name: 'The Seraphic Host', domain: 'radiant', summary: 'Angels who stand watch over the sanctuaries.' },
  { id: 'holdfast-wardens', name: 'The Holdfast Wardens', domain: 'radiant', summary: 'Guardians who hold the passes.' },
  { id: 'faultroad-guilds', name: 'The Faultroad Guilds', domain: 'neutral', summary: 'Merchants, guides and mercenaries of the shared roads.' },
  { id: 'old-concordance', name: 'The Old Concordance', domain: 'neutral', summary: 'Relics and works from before the Sundering.' },
];

export const SPECIES: SpeciesDef[] = [
  { id: 'mortal', name: 'Mortals', subtype: 'Mortal', summary: 'The common peoples of every domain.' },
  { id: 'champion', name: 'Champions', subtype: 'Champion', summary: 'Mortals raised by oath or blood into legend.' },
  { id: 'beast', name: 'Beasts', subtype: 'Beast', summary: 'Predators and herd-animals of the Wilds.' },
  { id: 'construct', name: 'Constructs', subtype: 'Construct', summary: 'Forged or enchanted made-things.' },
  { id: 'titan', name: 'Titans', subtype: 'Titan', summary: 'Colossal beings that predate the Sundering.' },
  { id: 'avatar', name: 'Avatars', subtype: 'Avatar', summary: 'Domain spirits given a body.' },
  { id: 'dragon', name: 'Dragons', subtype: 'Dragon', summary: 'The last broods of the old skies.' },
  { id: 'spirit', name: 'Spirits', subtype: 'Spirit', summary: 'Small lights and seedlings of the Wilds.' },
  { id: 'plant', name: 'Plantfolk', subtype: 'Plant', summary: 'Living trees, thorns and fungi.' },
  { id: 'undead', name: 'Undead', subtype: 'Undead', summary: 'The dead who did not stop.' },
  { id: 'arcanist', name: 'Arcanists', subtype: 'Arcanist', summary: 'Mortals who study the broken sky.' },
  { id: 'knight', name: 'Knights', subtype: 'Knight', summary: 'Oath-sworn riders of the Order.' },
  { id: 'cleric', name: 'Clerics', subtype: 'Cleric', summary: 'Lantern-keepers and healers.' },
  { id: 'angel', name: 'Angels', subtype: 'Angel', summary: 'Seraphs of the sanctuaries.' },
];

export const CHARACTERS: CharacterDef[] = [
  { id: 'aureth', name: 'Aureth', domain: 'flame', title: 'Sovereign of the Dominion of Flame', summary: 'Heir to the Ashen Crown and the shard of conquest.' },
  { id: 'sylvara', name: 'Sylvara', domain: 'wilds', title: 'The Evergrowing', summary: 'Voice of the Verdant Deep; the shard of growth.' },
  { id: 'morvath', name: 'Morvath', domain: 'umbral', title: 'Sovereign of the Umbral Court', summary: 'Keeper of the Last Silence; the shard of endings.' },
  { id: 'zephyrion', name: 'Zephyrion', domain: 'astral', title: 'The Starbound Sage', summary: 'Reader of the broken sky; the shard of foresight.' },
  { id: 'luminara', name: 'Luminara', domain: 'radiant', title: 'Sovereign of the Radiant Order', summary: 'Captain of the Dawn; the shard of judgment.' },
  { id: 'koreth', name: 'Koreth', domain: 'flame', title: 'Avatar of War', summary: 'War given a body; marches with every Crown army.' },
  { id: 'ylva', name: 'Ylva', domain: 'wilds', title: 'Avatar of the Wild', summary: 'The forest’s answer to every axe.' },
  { id: 'lumen', name: 'Lumen', domain: 'radiant', title: 'Avatar of Dawn', summary: 'The first light, in armor.' },
  { id: 'the-thane', name: 'The Thane of the Last Silence', domain: 'umbral', title: 'Executioner of the Court', summary: 'Morvath’s headsman; his verdicts are final.' },
  { id: 'echo-of-eternity', name: 'The Echo of Eternity', domain: 'astral', title: 'Resonance of the Throne', summary: 'The Concordance’s last echo, given a shape.' },
];

// ------------------------------------------------------------
// Per-card lore: [region, faction, art brief, optional character]
// ------------------------------------------------------------

type Row = [region: string, faction: string, art: string, character?: string];

const ROWS: Record<string, Row> = {
  // ---- Flame ----
  'WAR-C01': ['ashen-marches', 'cinder-clans', 'Young recruit in oversized basalt pauldrons, ash-streaked face, first march at dusk, three-quarter portrait'],
  'WAR-C02': ['cinderreach', 'cinder-clans', 'Skirmisher mid-leap across a magma channel, scarf of sparks, low angle, motion-blurred embers'],
  'WAR-C03': ['ironcrag', 'ninth-legion', 'Zealot braced behind a tower shield scorched black, ember-lit visor, basalt wall behind'],
  'WAR-C04': ['ashen-marches', 'cinder-clans', 'Duelist in lunge pose, thin forge-blade trailing orange light, ash storm backdrop'],
  'WAR-C05': ['cinderreach', 'ashen-crown', 'Champion charging with crowned halberd raised, banner of the Ashen Crown snapping behind', 'aureth'],
  'WAR-C06': ['cinderreach', 'drakeblood', 'Harrier on a leathery-winged mount diving over a lava river, screaming, heat shimmer'],
  'WAR-C07': ['ashen-marches', 'cinder-clans', 'Marauder crouched in ash, poison-greened fangs on a twin-bladed knife, half-lit by embers'],
  'WAR-C08': ['ashen-marches', 'cinder-clans', 'Martyr kneeling as his chest-forge cracks open, white-orange light spilling, reverent mood'],
  'WAR-C09': ['ironcrag', 'ninth-legion', 'Sentinel in a shield line, shoulder to shoulder, interlocked basalt shields, dawn through smoke'],
  'WAR-C10': ['emberforge', 'forgewrights', 'Runeguard champion with glowing rune plates warding a forge gate, anvil sparks'],
  'WAR-C12': ['cinderreach', 'ashen-crown', 'Herald blowing a horn of black glass, echoing sound rings visualised as heat waves'],
  'WAR-C13': ['ashen-marches', 'cinder-clans', 'Blood-bound colossus trampling a broken palisade, chains of red iron, wide low shot'],
  'WAR-C14': ['ashen-marches', 'ashen-crown', 'Warlord on a hill of slag raising a crimson standard, army silhouettes below, heroic upward angle'],
  'WAR-C15': ['ironcrag', 'forgewrights', 'Siege titan of riveted iron dragging a ram-beam, tiny soldiers at its feet for scale'],
  'WAR-C16': ['cinderreach', 'ashen-crown', 'Koreth towering over a burning plain, armor of living slag, war-drum horizon, mythic scale', 'koreth'],
  'FLM-C17': ['cinderreach', 'drakeblood', 'Ravager, a cinder-furred beast with molten pelt cracks, mid-charge, tusks lit from within'],
  'FLM-C18': ['ashen-marches', 'cinder-clans', 'Berserker screaming over fallen comrades, grief-lit by the fire he carries, tight close-up'],
  'FLM-C19': ['cinderreach', 'drakeblood', 'Emberwing drake rising out of a caldera, wings backlit translucent orange, vast sky'],
  'FLM-C20': ['emberforge', 'forgewrights', 'Raider just poured from the mould, still glowing at the joints, striding off the casting floor'],
  'WAR-T01': ['cinderreach', 'faultroad-guilds', 'Bazaar of lava-lit stalls under a bridge, hanging braziers, crowd of traders, warm busy tones'],
  'WAR-T02': ['ashen-marches', 'cinder-clans', 'Circular duelling pit of packed ash with blood-red sigils, spectators on tiered stone'],
  'WAR-T03': ['ashen-marches', 'cinder-clans', 'Vast ruined arena at sunrise, gates open, banners lit; implies endless contest'],
  'WAR-T04': ['cinderreach', 'ashen-crown', 'Throne sanctum of black glass beneath a crown-shaped lava skylight'],
  'WAR-R01': ['ashen-marches', 'cinder-clans', 'Tattered conquest banner planted in a cracked road, ash falling, soft tilt-shift'],
  'WAR-R02': ['cinderreach', 'ashen-crown', 'Blade of the Ashen Crown laid on dark velvet, heat-shimmer along the edge, product-style still life'],
  'WAR-R03': ['ironcrag', 'ninth-legion', 'Aegis of the Ninth Legion shield with scratched legion numeral, light from a high window'],
  'WAR-M01': ['ashen-marches', 'cinder-clans', 'Shaman pressing a hand-print of fire on a warrior’s shield, sparks arcing'],
  'WAR-M02': ['ashen-marches', 'ninth-legion', 'A single descending sword-stroke cutting through ash, the weak target already faded'],
  'WAR-M03': ['cinderreach', 'ashen-crown', 'Bolt of white-hot slag hurled from a gauntlet, tracing a long arc, retribution mood'],
  'WAR-M05': ['ashen-marches', 'ashen-crown', 'Generals rallying troops around a map of coals; torch-lit faces, determination'],
  'FLM-M06': ['cinderreach', 'forgewrights', 'Storm of cinders falling over a battlefield, all silhouettes caught in the same orange rain'],
  'WAR-I02': ['ashen-marches', 'cinder-clans', 'Duellist’s blade flaring bright an instant before the clash, time-frozen'],
  'WAR-I03': ['ashen-marches', 'cinder-clans', 'Ambush from a ridge: three spears of flame striking a charging rider mid-stride'],
  'WAR-I04': ['cinderreach', 'ashen-crown', 'A gauntlet crushing a spell-glyph into sparks, refusal gesture, tight frame'],
  'FLM-I05': ['ashen-marches', 'cinder-clans', 'Warrior’s eyes igniting, flames flaring from his shoulders, split-second fury'],
  'WAR-RS01': ['emberforge', 'forgewrights', 'Escalating furnace, each ring of the forge brighter than the last, countdown glyphs'],
  'WAR-RS02': ['emberforge', 'forgewrights', 'Eternal forge with three hammer-strikes etched into its brickwork, fire never banked'],
  'WAR-RS03': ['cinderreach', 'ashen-crown', 'Oath-stone cracked with a red vow slowly bleeding into stone, three notches'],
  'WAR-RS04': ['ashen-marches', 'cinder-clans', 'Blood-pact sigil carved in ash, each combat victory adding a red line'],
  'FLM-M07': ['emberforge', 'ashen-crown', 'Forge-cities answering a siege: a wall of ashfall and burning shrapnel across the field'],

  // ---- Wilds ----
  'NAT-C01': ['verdant-deep', 'moss-circle', 'Tiny faerie on a sunlit petal, wings catching light, shallow depth of field'],
  'NAT-C02': ['verdant-deep', 'moss-circle', 'Dryad half-emerging from a birch trunk, leaves falling and becoming small lights'],
  'NAT-C04': ['mirewood', 'stillwater', 'Nurturer wading in shallow water, planting glowing seeds along a creature’s back'],
  'NAT-C05': ['living-peaks', 'greenwardens', 'Sylph riding a storm front over a moss-covered ridge, hair trailing rain'],
  'NAT-C06': ['verdant-deep', 'greenwardens', 'Warden kneeling to lay hand on a young ally, vines responding up its arm'],
  'NAT-C07': ['thornmarch', 'redclaw', 'Brambleling, a knot of thorns shaped like a guard dog, bristling in a ruined archway'],
  'NAT-C08': ['verdant-deep', 'redclaw', 'Elderfang bear in profile, silver-grey fur, fangs worn, moss on its shoulders'],
  'NAT-C10': ['verdant-deep', 'redclaw', 'Alpha wolf-beast on a boulder, pack gathered below, moon behind, howl'],
  'NAT-C11': ['living-peaks', 'greenwardens', 'Elder treant rooted in a mountain pass, bark like cliff strata, birds nesting in its crown'],
  'NAT-C12': ['verdant-deep', 'moss-circle', 'Sunbloom avatar with petals of molten gold, striding through a meadow, pollen haze'],
  'NAT-C13': ['living-peaks', 'greenwardens', 'Worldseed Colossus, a walking hillside with a glowing seed at its heart, tiny forests on its back'],
  'NAT-C14': ['mirewood', 'stillwater', 'Grove nymph conjuring light from a lily pad, ripples spreading'],
  'NAT-C15': ['verdant-deep', 'moss-circle', 'Wildsong herald singing to a canopy of listening birds, shafts of light'],
  'NAT-C16': ['verdant-deep', 'greenwardens', 'Ylva rising from a tree-root throne, antlers of branches, forest at her back, mythic scale', 'ylva'],
  'WLD-C17': ['verdant-deep', 'redclaw', 'Moss-backed elk bounding through ferns, dappled light, motion'],
  'WLD-C18': ['mirewood', 'stillwater', 'Spore colonist releasing a cloud of glowing spores that coalesce into small spirits'],
  'NAT-T01': ['verdant-deep', 'greenwardens', 'Heart of the Ancient Forest: a hollow trunk-cathedral, roots forming an altar, shafts of green light'],
  'NAT-T03': ['mirewood', 'moss-circle', 'Small verdant shrine of stacked river stones glowing with moss light'],
  'NAT-T04': ['verdant-deep', 'greenwardens', 'Worldtree Sanctuary: a colossal tree whose branches hold whole villages, golden hour'],
  'NAT-R01': ['verdant-deep', 'redclaw', 'Totem of the Wild Herd carved with beasts, hung with feathers and bone charms'],
  'NAT-R02': ['thornmarch', 'greenwardens', 'Thornwhip coiled around a staff, each thorn catching light, still-life'],
  'NAT-R03': ['verdant-deep', 'moss-circle', 'Living bark-wrap growing around a warrior’s arm, leaves unfurling'],
  'NAT-M01': ['verdant-deep', 'moss-circle', 'Hand pressing a seed into a scar, green shoots running along it'],
  'NAT-M02': ['verdant-deep', 'moss-circle', 'Bloomburst: two flowers opening to release small spirit lights, soft bokeh'],
  'NAT-M03': ['living-peaks', 'greenwardens', 'The mountain’s verdict: a vast root punching up through a fortress floor'],
  'WLD-M07': ['verdant-deep', 'moss-circle', 'Renewing rain falling on a scorched glade, new shoots in the ashes'],
  'NAT-I01': ['verdant-deep', 'greenwardens', 'A ward of woven branches snapping into place around a surprised creature'],
  'NAT-I02': ['thornmarch', 'redclaw', 'Vines whipping up from the road to snare a charging soldier, dust cloud'],
  'NAT-I03': ['verdant-deep', 'redclaw', 'Pack ambush: a beast leaping from undergrowth beside a startled traveller'],
  'WLD-I05': ['thornmarch', 'stillwater', 'Bramble snare tightening around a rider’s arm, slowing the blow'],
  'NAT-RS01': ['verdant-deep', 'moss-circle', 'A seed in cupped hands with three glowing rings, slowly opening'],
  'NAT-RS02': ['verdant-deep', 'moss-circle', 'Spring returning to a battle-scarred field, green wave spreading outward'],
  'NAT-RS03': ['verdant-deep', 'greenwardens', 'Guardian grove: three trees grown into sentinels, glowing growth-rings'],
  'WLD-C19': ['mirewood', 'redclaw', 'Thornback matriarch with cubs on her back, thorns along her spine, protective stance'],
  'WLD-C20': ['living-peaks', 'redclaw', 'Stampede herald sounding a horn atop a charging herd, dust rolling downhill'],

  // ---- Umbral ----
  'DEA-C01': ['vael', 'gravekeepers', 'Grave sparrow perched on a toppled headstone, pale blue glow in its eyes'],
  'DEA-C02': ['vael', 'gravekeepers', 'Acolyte in grey cowl lighting a bone-candle, shadow standing taller than the body'],
  'DEA-C03': ['hollowmere', 'unburied', 'Rotting shambler lumbering from a barrow door, mist at its ankles, heavy silhouette'],
  'DEA-C04': ['hollowmere', 'unburied', 'Necrotic ooze pooling around a skeleton, acid-green translucence, glistening'],
  'DEA-C05': ['gravewind-vale', 'last-silence', 'Wailing specter over a ruined cathedral, mouth open, trailing ghostly ribbons'],
  'DEA-C06': ['hollowmere', 'unburied', 'Carrion scavenger, a crow-masked ghoul, picking over a battlefield at dusk'],
  'DEA-C07': ['vael', 'second-death', 'Lich’s herald holding a floating tome open, phylactery light under the cowl'],
  'DEA-C08': ['ossuary-spires', 'last-silence', 'Soulgorge revenant swallowing a stream of souls, armor ribs flared, dark halo'],
  'DEA-C09': ['hollowmere', 'unburied', 'Undying legionnaire in rusted plate rising from a grave mid-march, standard still in hand'],
  'DEA-C10': ['ossuary-spires', 'second-death', 'Tomb colossus rising through a collapsing crypt floor, shedding stone, scale shot'],
  'DEA-C11': ['vael', 'gravekeepers', 'Soul archivist cataloguing a glowing mote in a ledger bound in grey skin'],
  'DEA-C12': ['ossuary-spires', 'last-silence', 'Charnel wyrm coiled around a spire of ribs, jaws open, bone shards falling'],
  'DEA-C13': ['vael', 'gravekeepers', 'Bonecaller whistling, a small skeleton assembling itself from dust at her feet'],
  'DEA-C14': ['hollowmere', 'second-death', 'Ashborn reaper cloaked in ash, scythe-blade of dark glass, pale mist underfoot'],
  'DEA-C15': ['gravewind-vale', 'second-death', 'Doomsayer in a tattered pulpit, hand pointing, a crowd of ghosts listening'],
  'DEA-C16': ['vael', 'last-silence', 'The Thane of the Last Silence, a faceless executioner in iron mourning-armor, headsman’s blade, court gallery watching', 'the-thane'],
  'DEA-T01': ['vael', 'gravekeepers', 'Crypt of Echoing Souls: a vaulted crypt whose walls whisper in visible wisps'],
  'DEA-T02': ['ossuary-spires', 'second-death', 'Bone altar of stacked femurs, wax pooled, a single offering bowl'],
  'DEA-T03': ['vael', 'gravekeepers', 'Ossuary of Names: rows of skulls each etched with a name, faint light in the sockets'],
  'DEA-T04': ['hollowmere', 'last-silence', 'Sepulcher gateway, a massive door of grey stone ajar on darkness, cold light seeping out'],
  'DEA-R01': ['vael', 'gravekeepers', 'Urn of ashes on a stone ledge, grey dust spilling into a ring of candles'],
  'DEA-R02': ['gravewind-vale', 'gravekeepers', 'Grave shroud of woven grey thread draped over a shoulder-plate, funeral light'],
  'DEA-R03': ['ossuary-spires', 'second-death', 'Soul chain of silver links binding a floating spirit to a blade hilt'],
  'DEA-M01': ['gravewind-vale', 'last-silence', 'Shadow bolt leaving a gloved hand as a streak of violet-black, tearing the air'],
  'DEA-M02': ['vael', 'gravekeepers', 'Restless memories: a ghostly figure sitting up in a coffin, face half-formed'],
  'DEA-M03': ['vael', 'last-silence', 'Death’s Grasp: a skeletal hand of shadow closing around a warrior, tight crop'],
  'DEA-M04': ['ossuary-spires', 'second-death', 'Dark harvest: a priest drawing a thread of light from a kneeling soldier into a chalice'],
  'DEA-M05': ['gravewind-vale', 'last-silence', 'Siphon of vitality, a violet current flowing from a fallen king’s portrait to a living hand'],
  'DEA-I01': ['hollowmere', 'second-death', 'Withering grasp: a warrior’s armor rusting and crumbling as pale hands emerge from the ground'],
  'DEA-I03': ['vael', 'second-death', 'Sudden reaping, a scythe slicing across a wounded soldier’s outline, finished in one stroke'],
  'DEA-I04': ['hollowmere', 'last-silence', 'Grasp Beyond Death: a spectral fist smashing through a charging line'],
  'UMB-I05': ['ossuary-spires', 'second-death', 'Blood tithe offered at a ledger-table, a hooded clerk collecting, soldier kneeling'],
  'DEA-RS01': ['vael', 'gravekeepers', 'Rite of the Forgotten: candles burning down around an unmarked tomb, two counters left'],
  'DEA-RS02': ['ossuary-spires', 'second-death', 'Rite of Second Death: a corpse dissolving into dust as a priest closes the book'],
  'DEA-RS03': ['gravewind-vale', 'last-silence', 'Rite of the Long Night: the sky going dark over a cathedral, two stars left'],
  'UMB-C17': ['vael', 'last-silence', 'Reaper of Tithes carrying a tally-staff notched with names, coins glinting in the dark'],
  'UMB-C18': ['hollowmere', 'unburied', 'Wraithblade raider lunging out of fog, half-translucent blade, hasty angle'],
  'UMB-C19': ['ossuary-spires', 'last-silence', 'Cryptbound executioner testing his axe on the block, masked, court bell tolling'],
  'UMB-C20': ['ossuary-spires', 'second-death', 'Gravewrought Behemoth assembled from a hundred skeletons stitched in black iron'],
  'UMB-M06': ['vael', 'second-death', 'Soul reave: the pale outline of a creature pulled out of its body like cloth, coin-tolls echoing'],

  // ---- Astral ----
  'AST-C01': ['aurelian', 'starbound', 'Starlit acolyte pressing a star-map to her chest, constellations drifting off the page'],
  'AST-C02': ['folio-vaults', 'folio-archivists', 'Void scribe at a standing desk, discarding half-written pages that burn to blue ash'],
  'AST-C03': ['aurelian', 'celestial-host', 'Astral familiar, a lantern-sized star-fox curled on a telescope rail, constellation fur'],
  'AST-C04': ['the-drift', 'aether-wrights', 'Runebound sentinel guarding a floating-city gate, runes glowing on stone plates'],
  'AST-C06': ['aurelian', 'starbound', 'Starfall oracle reading a falling star’s trajectory, silver reflection on her mask'],
  'AST-C07': ['the-drift', 'celestial-host', 'Nebula weaver with wings of woven cloud-light, drifting over a floating spire'],
  'AST-C08': ['folio-vaults', 'folio-archivists', 'Conclave archivist ascending a ladder among floating tomes, lantern of constellations'],
  'AST-C09': ['suspended-ruins', 'celestial-host', 'Constellation serpent coiling through a ruined arch, scales marked with star-points'],
  'AST-C10': ['suspended-ruins', 'celestial-host', 'Aetherbound leviathan breaching through a dimensional crack, scale shot, silver-blue'],
  'AST-C11': ['folio-vaults', 'folio-archivists', 'Scrollkeeper offering a freshly unfurled scroll that glows, library cathedral behind'],
  'AST-C12': ['aurelian', 'celestial-host', 'The Echo of Eternity, a vast winged shape made of overlapping afterimages, observatory dome shattered above', 'echo-of-eternity'],
  'AST-C13': ['aurelian', 'starbound', 'Fatespinner drawing threads of light from a loom, three strands braiding together'],
  'AST-C14': ['the-drift', 'celestial-host', 'Celestial watcher on a floating balcony, armor like frosted glass, staring at the horizon'],
  'AST-C15': ['aurelian', 'starbound', 'Starweaver matriarch spinning a new constellation between her hands, young sages watching'],
  'AST-C16': ['folio-vaults', 'aether-wrights', 'Arcane titan assembled from library shelves and brass gears, a tome in its chest-cavity'],
  'AST-T01': ['aurelian', 'starbound', 'Conclave Spire at night, beam of light into a dome of stars, scholars on balconies'],
  'AST-T02': ['suspended-ruins', 'celestial-host', 'Hall of Echoes, a vast chamber where every footstep leaves a glowing ripple'],
  'AST-T03': ['aurelian', 'starbound', 'Observatory of Fates, a brass telescope aimed through a roof of broken glass'],
  'AST-T04': ['the-drift', 'aether-wrights', 'Stellar Nexus: a floating platform of interlocking rings projecting a protective dome'],
  'AST-R01': ['folio-vaults', 'aether-wrights', 'Starlight prism splitting a ray into seven spell-colours, workbench still life'],
  'AST-R02': ['aurelian', 'starbound', 'Runed staff leaning against an observatory rail, sigils shimmering'],
  'AST-R03': ['folio-vaults', 'folio-archivists', 'Orb of foreknowledge, a cloudy sphere showing three futures, held in brass claws'],
  'AST-M01': ['folio-vaults', 'folio-archivists', 'A single page lifting into the air and glowing as it is read'],
  'AST-M02': ['the-drift', 'aether-wrights', 'Time slip: a creature’s outline dissolving into clock-hand shards and reforming elsewhere'],
  'AST-M03': ['folio-vaults', 'folio-archivists', 'Void catalogue pulling two glowing cards from a grave into an index drawer'],
  'AST-M04': ['aurelian', 'starbound', 'Celestial wisdom: three constellations sinking into a scholar’s open book'],
  'AST-M05': ['folio-vaults', 'starbound', 'Surge of insight: lightning-white ink pouring from a quill, eyes widening'],
  'AST-I01': ['the-drift', 'starbound', 'Refute the Void: a hand pressing a luminous glyph flat, silencing a spell'],
  'AST-I02': ['aurelian', 'starbound', 'Conclave Decree: a judging council extending seven palms to shatter an incoming spell'],
  'AST-I03': ['suspended-ruins', 'aether-wrights', 'Phase shield: a warrior half-blinking out of reality, geometric ripples'],
  'AST-I04': ['suspended-ruins', 'aether-wrights', 'Temporal rift opening between two combatants, one pulled backwards through it'],
  'AST-RS02': ['aurelian', 'starbound', 'Stellar convergence: two stars aligning above an observatory, counter rings turning'],
  'AST-RS03': ['folio-vaults', 'folio-archivists', 'Sealed tomes chained on a lectern, two seals left, pages glowing at the edges'],
  'AST-RS04': ['suspended-ruins', 'celestial-host', 'The Endless Cycle: a ring-shaped hourglass turning slowly in empty space'],
  'AST-C17': ['folio-vaults', 'starbound', 'Stormglass savant with a glass-shard staff, lightning arcing between spell-casts'],
  'AST-C18': ['the-drift', 'celestial-host', 'Skyfracture drake slipping through a crack in the sky, edges of the crack glowing'],

  // ---- Radiant ----
  'RAD-C01': ['dawnspire', 'order-of-dawn', 'Squire on first watch beside a tall gate, lantern in one hand, sword too big for him'],
  'RAD-C02': ['lantern-bridges', 'lantern-clergy', 'Courier racing across a lamp-lit bridge with a sealed scroll-case, scarf trailing'],
  'RAD-C03': ['holdfast', 'holdfast-wardens', 'Oathbound sentinel standing inside a narrow pass, towering shield-wall, small body behind'],
  'RAD-C04': ['first-light', 'lantern-clergy', 'Cleric kneeling beside a wounded soldier, hands glowing warm gold'],
  'RAD-C05': ['dawnspire', 'order-of-dawn', 'Lightbound knight with a sun-bannered shield turning to meet a charge, steady stance'],
  'RAD-C06': ['dawnspire', 'order-of-dawn', 'Aegis champion with ward-rune pauldrons, light bending around her shield-arm'],
  'RAD-C07': ['lantern-bridges', 'lantern-clergy', 'Choir of Light singing on a bridge pier, golden voices made visible as bands of light'],
  'RAD-C08': ['first-light', 'lantern-clergy', 'Aegis cleric holding a lantern aloft over the line, light forming a shell around allies'],
  'RAD-C09': ['dawnspire', 'order-of-dawn', 'Vanguard of the Order in tower-shield line on a stone stairway, dawn behind, banners'],
  'RAD-C10': ['first-light', 'order-of-dawn', 'Dawnbringer paladin with sun-bright sword, wounds closing as she strikes'],
  'RAD-C11': ['holdfast', 'holdfast-wardens', 'Sunward avenger answering a charge from a mountain ledge, flare of light on her blade'],
  'RAD-C12': ['holdfast', 'holdfast-wardens', 'Radiant colossus, a gilded stone statue walking in the pass, kneeling villagers in its shadow'],
  'RAD-C16': ['dawnspire', 'seraphic-host', 'Lumen rising from a sunburst above the city, armor of white metal and morning light, mythic scale', 'lumen'],
  'WAR-C11': ['first-light', 'order-of-dawn', 'Dawnguard paladin lifting a wounded knight, light moving from sword to wound'],
  'NAT-C09': ['first-light', 'holdfast-wardens', 'Luminous warden in green-gold armor, a living vine of light around her sword'],
  'NAT-C03': ['holdfast', 'holdfast-wardens', 'Bulwark of Thorns, a barbed shield-wall woven of thorn and steel, guard-dog posture'],
  'RAD-T01': ['dawnspire', 'lantern-clergy', 'Sanctuary of Dawn: a courtyard of white stone with soft morning shafts, wounded resting'],
  'RAD-T02': ['first-light', 'lantern-clergy', 'Bastion chapel with narrow stained-glass windows, shield-bearing statues, quiet'],
  'RAD-T03': ['dawnspire', 'order-of-dawn', 'Hall of Oaths, knights swearing on a long table of stone, banners hung overhead'],
  'RAD-T04': ['dawnspire', 'seraphic-host', 'Cathedral of the First Light, vast nave with columns of gold light, tiny worshippers'],
  'RAD-R01': ['first-light', 'lantern-clergy', 'Dawnfire aegis: a small shield-shaped lantern held out, a flame steady inside'],
  'RAD-R02': ['dawnspire', 'order-of-dawn', 'Aegis plate on a smith’s bench, polished surface reflecting morning'],
  'RAD-R03': ['dawnspire', 'order-of-dawn', 'Banner of the Order, white and gold, hung in a stone vault, dust in the light'],
  'RAD-M01': ['first-light', 'lantern-clergy', 'Blessing of light settling around a young knight like a cloak, soft rays'],
  'RAD-M02': ['dawnspire', 'order-of-dawn', 'Judgment of Dawn: a beam of golden light falling on one charging figure, the rest in shadow'],
  'RAD-M03': ['first-light', 'lantern-clergy', 'Sunburst scattering over a field of fallen, wounds closing, golden rain'],
  'WAR-M04': ['first-light', 'order-of-dawn', 'Rallying hymn: choir and soldiers singing in unison, light lifting from every banner'],
  'RAD-I01': ['holdfast', 'holdfast-wardens', 'Guardian’s resolve: a warden bracing against the shock of a blow, light flaring at her shoulders'],
  'RAD-I02': ['lantern-bridges', 'order-of-dawn', 'Righteous shield: a hexagonal pane of gold light locking into place before a knight'],
  'RAD-I03': ['first-light', 'lantern-clergy', 'Funeral Light, two small flames drawn from a field of graves into a lantern'],
  'WAR-I01': ['dawnspire', 'order-of-dawn', 'Aegis of Light: a small gold shield blooming over a squire’s shoulder'],
  'RAD-RS01': ['dawnspire', 'order-of-dawn', 'Rite of the Vigil: knights keeping watch around a candle, two counters unlit'],
  'RAD-RS03': ['dawnspire', 'order-of-dawn', 'Chronicle of Shields, a mural wall where every shield-blow adds a gilded line'],
  'RAD-RS04': ['lantern-bridges', 'seraphic-host', 'Dawnstar Beacon, a lighthouse-like tower with a star at the top, three counter rings'],
  'RAD-C13': ['dawnspire', 'order-of-dawn', 'Standard-Bearer of the Order leading a charge, banner high, knights behind in echelon'],
  'RAD-C14': ['lantern-bridges', 'order-of-dawn', 'Dawnlance cavalier mid-charge across a bridge, lance-tip pooling light, low shot'],
  'RAD-C15': ['dawnspire', 'seraphic-host', 'Seraph of the Vigil, six-winged, hovering above the city at dusk, a lantern in each hand'],

  // ---- Neutral ----
  'NEU-C01': ['fault-roads', 'faultroad-guilds', 'Wayfarer guide with a patched cloak and compass, a road fracture visible behind'],
  'NEU-C02': ['fault-roads', 'faultroad-guilds', 'Hedge knight resting under a signpost, dented helm on a knee, plain armor'],
  'NEU-C03': ['cairnmarket', 'faultroad-guilds', 'Gilded champion posed on a trophy podium, over-polished armor, hired glory'],
  'NEU-T01': ['fault-roads', 'faultroad-guilds', 'Crossroads shrine of stacked road-stones, offerings from every domain'],
  'NEU-R01': ['cairnmarket', 'faultroad-guilds', 'Lucky coin mid-spin, three domain sigils glinting on its face'],
  'NEU-R02': ['fault-roads', 'faultroad-guilds', 'Traveler’s talisman hanging from a pack, small charms from many lands'],
  'NEU-M01': ['cairnmarket', 'old-concordance', 'Purge the Profane: a white ritual blade slicing a temple, relic and rite into pieces'],
  'NEU-I01': ['cairnmarket', 'old-concordance', 'Unraveling: a spell unthreading into loose light as a bronze rune-key turns'],

  // ---- Phase 3 additions ----
  'FLM-C21': ['ashen-marches', 'cinder-clans', 'Cinderclaw duelist flourishing two hooked blades in the dueling pit, ash falling like snow'],
  'FLM-C22': ['ironcrag', 'ninth-legion', 'Bloodshrine zealot kneeling at a red-lit altar, offering cup raised, veins glowing'],
  'FLM-C23': ['ashen-marches', 'ashen-crown', 'Momentum champion leading a triple-line charge, banner whip-cracking behind him'],
  'FLM-T05': ['emberforge', 'ashen-crown', 'Triumph terrace: a stepped war-bazaar dais where crowds roar and laurels rain'],
  'FLM-M08': ['ashen-marches', 'cinder-clans', 'Blood rite: a blade-witness sealing a pact above a brazier, red smoke rising'],
  'WLD-C21': ['verdant-deep', 'moss-circle', 'Everbloom sapling splitting a flagstone, new leaves unfolding in stop-motion'],
  'WLD-C22': ['thornmarch', 'greenwardens', 'Wandering grove uprooting itself at dusk, lantern-moths trailing, roots like a skirt'],
  'WLD-C23': ['living-peaks', 'redclaw', 'Chameleon colossus half-visible against a cliff face, only its eye catching the light'],
  'WLD-M08': ['verdant-deep', 'moss-circle', 'Symbiotic surge: vines and beasts moving as one organism toward the light'],
  'WLD-T05': ['verdant-deep', 'greenwardens', 'Elder grove council: a ring of ancient treant heads bent together, fireflies voting'],
  'UMB-C21': ['vael', 'last-silence', 'Cursebound widow in mourning lace, writing a name in a black ledger by candle'],
  'UMB-C22': ['cairnmarket', 'second-death', 'Bloodprice summoner weighing a heartbeat in a coin-scale, patron watching'],
  'UMB-M07': ['vael', 'last-silence', 'Mortgage of shadows: a contract signing itself, wax seal still warm'],
  'UMB-I06': ['ossuary-spires', 'gravekeepers', "Ledger's due: a collector presenting an invoice to a terrified ghost"],
  'AST-M06': ['aurelian', 'starbound', 'Foreseen path: a forked road sketched in starlight, one branch already fading'],
  'AST-M07': ['suspended-ruins', 'aether-wrights', 'Echo the stars: one constellation mirrored perfectly in a rift-lake below'],
  'AST-M08': ['aurelian', 'starbound', 'Deferred judgement: a gavel of frozen light hanging mid-strike above a courtroom of sages'],
  'AST-C19': ['folio-vaults', 'folio-archivists', 'Prophecy adept reading a book whose pages turn ahead of her fingers'],
  'AST-T05': ['the-drift', 'celestial-host', 'Fateweaver loom: a loom of light threads stretching between floating islands'],
  'RAD-M04': ['holdfast', 'lantern-clergy', 'Sanctuary light: one lamp on a stone sill holding back a mile of dark'],
  'RAD-T05': ['dawnspire', 'order-of-dawn', 'Edict of Dawn: a monk-noble unrolling a scroll of golden law from a high balcony'],
  'RAD-R04': ['lantern-bridges', 'lantern-clergy', "Warden's decree: a wax-sealed badge of office held against dawn light"],
  'RAD-C17': ['dawnspire', 'lantern-clergy', 'Inquisitor of dawn with a censer and a ledger, questioning a shadow'],
  'RAD-C18': ['first-light', 'order-of-dawn', 'Judgment caller standing calm as a battlefield bends around him, scales of light in hand'],
  'RAD-I04': ['holdfast', 'holdfast-wardens', 'Aegis of Dawn: a golden bell-jar of light settling over a sleeping soldier'],
  'NEU-C04': ['fault-roads', 'faultroad-guilds', 'Road watchman leaning on a spear at a crossroads marker, lantern above'],
  'NEU-C05': ['cairnmarket', 'faultroad-guilds', 'Cairn broker under a striped tent, scales out, two customers waiting'],
  'NEU-M02': ['fault-roads', 'faultroad-guilds', 'Fresh supplies: a merchant swapping a worn pack for a new one mid-stride'],
  'NEU-T02': ['fault-roads', 'faultroad-guilds', 'Waystation camp: a ring of tents around a fire, road fracture glowing beyond'],
  'NEU-R03': ['cairnmarket', 'old-concordance', 'Signal horn of bronze and bone on a standard pole, sound-lines carved'],
  'HYB-C01': ['ashen-marches', 'unburied', 'Ashen revenant: a burning knight-shape walking out of a funeral pyre upright'],
  'HYB-RS01': ['emberforge', 'second-death', 'Bloodfire ritual: a furnace-altar where the fuel is names, read aloud'],
  'HYB-T01': ['holdfast', 'greenwardens', 'Bastion grove: living towers of tree and wall grown together, lanterns in the boughs'],
  'HYB-C08': ['holdfast', 'greenwardens', 'Grovewarden paladin in bark-plate armor, moss crest, shield of woven oak'],
  'HYB-M01': ['folio-vaults', 'gravekeepers', 'Rite of forbidden lore: a librarian in grey reading a black book by starlight'],
  'HYB-R01': ['vael', 'folio-archivists', 'Ledger of unwritten names: floating pages of blank vellum stitching themselves'],
  'HYB-M02': ['aurelian', 'drakeblood', 'Mirrored volley: a spell-arrow split into twins mid-flight, star-map behind'],
  'HYB-I01': ['dawnspire', 'starbound', 'Conclave verdict: seven robed arms raised in unison beside a radiant seal'],
  'HYB-C04': ['thornmarch', 'redclaw', 'Direclaw alpha on a ridge, ember-eyed, pack fanned out below in the brush'],
  'HYB-C05': ['first-light', 'order-of-dawn', 'Dawnfire crusader: a knight whose standard is a lit lamp on a spear'],
  'HYB-M04': ['first-light', 'order-of-dawn', 'Oathfire charge: knights crossing a bridge of dawn light, blades first-strike bright'],
  'HYB-C06': ['thornmarch', 'moss-circle', 'Starsong druid conducting a choir of falling stars, seeds sprouting at her feet'],
  'HYB-M03': ['verdant-deep', 'gravekeepers', 'Compost the fallen: a grave mound blooming overnight with new green'],
  'HYB-C07': ['first-light', 'last-silence', 'Funeral knight buried standing in full armor, a coin on the shield, dawn behind'],
};

/** species derived from subtypes; the first non-generic match wins */
const SPECIES_BY_SUBTYPE: Record<string, string> = Object.fromEntries(
  SPECIES.filter((x) => x.subtype).map((x) => [x.subtype as string, x.id]),
);

export function speciesFromSubtypes(subtypes: string[]): string | undefined {
  const ids = subtypes.map((s) => SPECIES_BY_SUBTYPE[s]).filter(Boolean) as string[];
  return ids.find((id) => id !== 'mortal') ?? ids[0];
}

export const CARD_LORE: Record<string, Omit<CardLore, 'species'> & { species?: string }> = Object.fromEntries(
  Object.entries(ROWS).map(([id, [region, faction, art, character]]) => [
    id,
    { plane: PLANE.id, region, faction, art, ...(character ? { character } : {}) },
  ]),
);

export const REGION_MAP = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
export const FACTION_MAP = Object.fromEntries(FACTIONS.map((f) => [f.id, f]));
export const SPECIES_MAP = Object.fromEntries(SPECIES.map((x) => [x.id, x]));
export const CHARACTER_MAP = Object.fromEntries(CHARACTERS.map((c) => [c.id, c]));
