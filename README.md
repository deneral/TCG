# Echoes of Eternity

A competitive high-fantasy collectible card game of Sovereigns, Essence and Echoes —
play against five levels of AI in the browser. Core Set: **The Shattered Realms**.

The world was shattered by an ancient cataclysm. Five domains contend for what remains:
the **Dominion of Flame**, the **Wilds of the Eternal**, the **Umbral Court**, the
**Astral Conclave** and the **Radiant Order**. You play a Sovereign — an ancient
monarch, a dragon, a starbound sage — with a passive identity ability and a signature
**Ascendant Power** fueled by Echoes.

- **240 playable cards** — 5 domains × ~42 + 13 neutral + **14 hybrid cards**,
  5 Sovereigns, **25 decks**: 15 archetypes (3 per domain) + 10 dual-domain decks
- **Two-domain deckbuilding** (Phase 3): your Sovereign sets the primary domain;
  optionally choose one secondary domain (≤12 cards, ≥24 primary, ≤16 neutral);
  hybrid cards require both of their domains
- Each domain has a distinct mechanical identity — Flame (Bloodshed/Momentum/
  Overcommit/Challenge), Wilds (Bloom/Symbiosis/Migration/Overgrowth), Umbral
  (Reclaim/Bargain/Debt/Haunting), Astral (Foresee/Distortion/Delay/Reflection),
  Radiant (Edict/Aegis/Conviction/Judgment) — with new mechanics implemented as
  data: scry, spell copying, scheduled effects, damage-prevention shields,
  attack-restriction edicts, the Challenge combat keyword and health-paying costs
- Essence is the primary resource (1→10 over turns); **Echoes are earned** through
  meaningful gameplay events and power the 4-Echo once-per-turn Ascendant Powers
- Stack-based spells with response windows, interventions, counters, combat
  keywords (First Strike, Trample, Deathtouch, Guard, Ward, Challenge, …),
  temples, relics, equipment, rituals and tokens
- Fully data-driven content: cards, Sovereigns, domains, archetypes and
  expansions are data — adding content extends testing and reports automatically
- Five AI skill levels with measurably different decision quality; the AI
  understands the new mechanics and adapts strategy by Sovereign domain
- Complete automated test infrastructure: per-card coverage with an effect
  oracle, per-Sovereign profiles, interaction/property/stress suites,
  deterministic match simulations and balance reports
- Browser deckbuilder with live two-domain legality validation

## Develop

    npm ci
    npm run dev            # http://localhost:3000
    npm test               # full test suite (engine, cards, sovereigns, AI, sims…)
    npm run lint           # eslint
    npx tsc --noEmit       # typecheck
    npm run build          # production build

## Reports & simulation

    npm run simulate             # balance matrix → docs/PHASE3_BALANCE_REPORT.md (slow)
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
| [docs/BALANCE_REPORT.md](docs/BALANCE_REPORT.md) | Phase 2 balance matrix (superseded, kept for the record) |
| [docs/BALANCE_CHANGELOG.md](docs/BALANCE_CHANGELOG.md) | Phase 1–2 balance changes with evidence |
| [docs/AI_LEVELS.md](docs/AI_LEVELS.md) | AI skill-level ladder results (generated) |

### Phase 3 documents

| Document | Content |
| --- | --- |
| [docs/PHASE3_BASELINE.md](docs/PHASE3_BASELINE.md) | The Phase 3 baseline audit (as uploaded) |
| [docs/PHASE3_DESIGN_BIBLE.md](docs/PHASE3_DESIGN_BIBLE.md) | The Phase 3 design specification (domains, mechanics, rules) |
| [docs/PHASE3_CARD_AUDIT.md](docs/PHASE3_CARD_AUDIT.md) | Verdict for every one of the 240 cards |
| [docs/PHASE3_ARCHETYPES.md](docs/PHASE3_ARCHETYPES.md) | The 15 archetypes and the 10 dual-domain decks |
| [docs/PHASE3_DECKBUILDING.md](docs/PHASE3_DECKBUILDING.md) | The two-domain deckbuilding rules |
| [docs/PHASE3_BALANCE_REPORT.md](docs/PHASE3_BALANCE_REPORT.md) | The 25-deck balance matrix (generated) |
| [docs/PHASE3_BALANCE_CHANGELOG.md](docs/PHASE3_BALANCE_CHANGELOG.md) | All 12 evidence-based balance rounds |
| [docs/PHASE3_TEST_REPORT.md](docs/PHASE3_TEST_REPORT.md) | Final test/build/simulation results |

## Publish on GitHub Pages

1. Create a repo and push the contents of this folder to `main`.
2. Settings → Pages → Source: **GitHub Actions**.
3. The workflow tests, builds and deploys automatically.

## Game rules quick reference

- The turn has three phases: **Creation** (the active player casts any card; the
  opponent may cast Miracles) → **Combat** (attackers and blockers are declared;
  both players may cast Miracles) → **Dawn** (the turn-ending response window; both
  players may cast Miracles; Essence refills 1→10 over turns, hand limit 7 at the end).
- Creature spells enter with summoning sickness (unless Haste); creatures, temples,
  relics and rituals are cast during your own Creation; **Miracles and Interventions**
  can be cast in any response window by either player.
- Spells, abilities and Ascendant Powers use the **stack** (LIFO) with priority passes.
- **Echoes**: capped at 2 generation/turn and 6 stored. Granted by: your creatures
  being destroyed by an opponent (Fallen Presence), your combat damage reaching an
  opposing Sovereign (Sovereign Strike, once/turn), and card effects.
- **Ascendant Power**: 4 Echoes, once per turn, during your Creation.
- Lose at 0 Health — or when forced to draw from an empty deck.

## World and visual identity (Phase 2)
- `docs/SHATTERED_REALMS_WORLD_BIBLE.md` — history, geography, the five domains, factions, characters, relationships.
- `docs/VISUAL_STYLE_GUIDE.md` — palettes, type, card frame, artwork spec, motion.
- `src/lib/game/lore.ts` — regions, factions, species, characters and a per-card art brief; merged onto every card and validated by tests.
- `src/lib/design/tokens.ts` + `src/app/tokens.css` — domain/rarity/type/spacing/motion tokens (contrast-tested).
- `npm run report:art` — writes `docs/ART_MANIFEST.md`. Commissioned art goes in `public/art/<cardId>.webp` (800×480); `CardArtwork` shows it over the interim procedural plate.
