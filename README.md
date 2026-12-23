# Echoes of Eternity

A competitive high-fantasy collectible card game of Sovereigns and Essence —
play against five levels of AI in the browser. Core Set: **The Shattered Realms**.

The world was shattered by an ancient cataclysm. Five domains contend for what remains:
the **Dominion of Flame**, the **Wilds of the Eternal**, the **Umbral Court**, the
**Astral Conclave** and the **Radiant Order**. You command a **Sovereign — any
creature card you choose** — from the Sovereign zone: its static effects are always
active and its activated abilities are yours for their normal Essence costs.

- 205 playable cards (5 domains + 9 neutral + 7 prismatic multicolor legendaries),
  **every creature is an eligible Sovereign**, 10 archetype decks + 7 multicolor
  decks (each led by a designed Sovereign creature)
- **Essence is the only resource** — no Echoes, no colored mana. Maximum Essence
  grows with YOUR turn number (1 → 12 across the match) and fully refreshes at
  the beginning of each of your turns; unspent Essence does not carry over
- **Color identity deckbuilding**: your Sovereign's colors (Flame / Wilds / Umbral /
  Astral / Radiant) define the deck — a card is legal when it shares **at least
  one** color with your Sovereign (multicolor cards partially match); Neutral
  cards are legal everywhere; no Neutral limit, no domain minimum. Decks are
  exactly **39 cards + 1 Sovereign**, max 3 copies (1 legendary), and the
  Sovereign never appears in its own main deck
- Stack-based spells with response windows, interventions, counters, combat
  keywords (First Strike, Trample, Deathtouch, Guard, Ward, …), temples, relics,
  rituals and tokens — with a **graphical card stack** and combat arrows
  (attack vs block) resolved from the actual controller of every attacker
- Fully data-driven content: cards, domains and expansions are data —
  adding content extends testing and reports automatically
- Five AI skill levels with measurably different decision quality
- Complete automated test infrastructure: per-card coverage with an effect oracle,
  Sovereign-zone rule suites, interaction/property/stress tests, deterministic
  match simulations and balance reports

## Develop

    npm ci
    npm run dev            # http://localhost:3000
    npm test               # full test suite (engine, cards, sovereigns, AI, sims…)
    npm run lint           # eslint
    npx tsc --noEmit       # typecheck
    npm run build          # production build

## Reports & simulation

    npm run simulate             # balance matrix → docs/BALANCE_REPORT.md (slow)
    npm run simulate:multi       # multicolor balance → docs/BALANCE_MULTICOLOR.md
    GAMES=40 npm run simulate   # larger sample
    npm run report:coverage      # per-card + per-Sovereign coverage reports
    npm run report:ai            # five-level AI ladder evaluation

Generated documentation lives in `docs/`:

| Document | Content |
| --- | --- |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | System architecture |
| [docs/IDENTITY_AUDIT.md](docs/IDENTITY_AUDIT.md) | The 2026 identity audit (baseline, gaps, opportunities) |
| [docs/SOVEREIGN_DESIGN.md](docs/SOVEREIGN_DESIGN.md) | The 2026 identity rework design bible (Sovereigns, domains, decks, cards) |
| [docs/REWORK_AUDIT.md](docs/REWORK_AUDIT.md) | The 2026 rework audit (baseline, bugs, decisions) |
| [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) | What was executed, in order |
| [docs/TESTING_STRATEGY.md](docs/TESTING_STRATEGY.md) | The 12 test suites and harness contracts |
| [docs/CARD_COVERAGE.md](docs/CARD_COVERAGE.md) | Per-card test coverage (generated) |
| [docs/SOVEREIGN_COVERAGE.md](docs/SOVEREIGN_COVERAGE.md) | Per-Sovereign test coverage (generated) |
| [docs/BALANCE_REPORT.md](docs/BALANCE_REPORT.md) | Balance matrix, win rates, card attribution (generated) |
| [docs/BALANCE_MULTICOLOR.md](docs/BALANCE_MULTICOLOR.md) | Multicolor deck win rates and synergy probes (generated) |
| [docs/BALANCE_CHANGELOG.md](docs/BALANCE_CHANGELOG.md) | Every balance change with evidence |
| [docs/AI_LEVELS.md](docs/AI_LEVELS.md) | AI skill-level ladder results (generated) |
| [docs/PHASE4_IMPLEMENTATION_REPORT.md](docs/PHASE4_IMPLEMENTATION_REPORT.md) | Phase 4: Echo identities, multicolor, graphical stack, combat UI |
| [docs/PHASE5_IMPLEMENTATION_REPORT.md](docs/PHASE5_IMPLEMENTATION_REPORT.md) | Phase 5: any-creature Sovereigns, 39+1 decks, single-resource Essence |

## Publish on GitHub Pages

1. Create a repo and push the contents of this folder to `main`.
2. Settings → Pages → Source: **GitHub Actions**.
3. The workflow tests, builds and deploys automatically.

## Game rules quick reference (Phase 5)

- **Decks** are exactly **39 main-deck cards + 1 Sovereign** (40 total). Max 3
  copies of each card (1 for legendaries). The Sovereign is a creature card
  selected separately — it never appears in your 39.
- **The Sovereign zone**: your Sovereign creature commands from a dedicated
  command zone. It cannot attack, block, be sacrificed, destroyed, exiled,
  damaged, targeted or otherwise affected by battlefield interactions. Its
  **static effects are always active**; its **activated abilities** are usable
  as though it were on the battlefield — normal Essence costs, timing and
  restrictions (once-per-turn tracked, exhaust costs exhaust the Sovereign
  until the next turn) — and they resolve through the stack with priority.
  Battlefield-dependent triggers (enter-the-battlefield, death, combat
  triggers) do not fire from the Sovereign zone unless a card is explicitly
  designed for it (`sovereignZone: true`).
- **Colors**: Flame, Wilds, Umbral, Astral, Radiant. A card is legal in your
  deck when it shares **at least one color** with your Sovereign — multicolor
  cards partially match. Neutral/colorless cards are legal in every deck. A
  colorless Sovereign permits only Neutral cards.
- **Essence is the only resource**. Maximum Essence follows **your own turn
  number**: 1 (turn 1), 2 (2–3), 3 (4–6), 4 (7–10), 5 (11–15), 6 (16–21),
  7 (22–28), 8 (29–36), 9 (37–45), 10 (46–55), 11 (56–66), 12 (67+). It
  refreshes fully at the beginning of each of your turns and unspent Essence
  does not carry over. Both players progress independently. There are no Echoes.
- The turn has three phases: **Creation** (the active player casts any card; the
  opponent may cast Miracles) → **Combat** (attackers and blockers are declared;
  both players may cast Miracles) → **Dawn** (the turn-ending response window;
  both players may cast Miracles; hand limit 7 at the end).
- Creature spells enter with summoning sickness (unless Haste); creatures, temples,
  relics and rituals are cast during your own Creation; **Miracles and Interventions**
  can be cast in any response window by either player.
- Spells, abilities and Sovereign abilities use the **stack** (LIFO) with priority passes.
- Lose at 0 Health — or when forced to draw from an empty deck.

## World and visual identity (Phase 2)
- `docs/SHATTERED_REALMS_WORLD_BIBLE.md` — history, geography, the five domains, factions, characters, relationships.
- `docs/VISUAL_STYLE_GUIDE.md` — palettes, type, card frame, artwork spec, motion.
- `src/lib/game/lore.ts` — regions, factions, species, characters and a per-card art brief; merged onto every card and validated by tests.
- `src/lib/design/tokens.ts` + `src/app/tokens.css` — domain/rarity/type/spacing/motion tokens (contrast-tested).
- `npm run report:art` — writes `docs/ART_MANIFEST.md`. Commissioned art goes in `public/art/<cardId>.webp` (800×480); `CardArtwork` shows it over the interim procedural plate.

## Screens and interface (Phase 3)
Hash-routed app shell (`#/`, `#/play`, `#/decks`, `#/builder/<id>`, `#/settings`) plus `/catalog` (Collection) and `/lab`.
- **Play:** pick a deck (preset or your own) and an opponent, set AI skill 1–5.
- **Decks / Deckbuilder:** build around a Sovereign; live legality, curve, type split, interaction count, synergy tags and plan summary; save, duplicate, delete.
- **Settings:** volumes (stored), motion, effects quality, text size, opponent pace, auto-pass, haptics. Saved to `localStorage`; the game still runs if storage is blocked or corrupted.
- **Match:** iPad-landscape layout with compact Sovereign plaques, a dedicated portrait arrangement, tap-to-arm / tap-to-play (or Play button), long-press inspect, match menu sheet, condensed result screen.
- Browser checks: `docs/BROWSER_VERIFICATION.md` (emulated tablets, not physical hardware).
