# Production Baseline

Measured 2026-12-19 on the uploaded repository, before any production changes.

## Environment
- Node/npm in sandbox; `npm ci` from existing lockfile succeeded.
- Next 16.5.1, React 19.3.1, Vitest 2.1.9, Tailwind 4.3.3.

## Verification results
| Check | Result |
| --- | --- |
| `npx vitest run` | 12 files, 298 tests, all pass (49 s) |
| `tsc --noEmit` | pass, no errors |
| `eslint` | pass, no output |
| `npm run build` | pass; static export of `/`, `/catalog`, `/lab`, `/_not-found` |

No pre-existing failures. No warnings beyond npm upgrade notice.

## Existing functionality
- Deterministic engine: stack, priority, combat, state-based actions, seeded RNG.
- 189 registered cards (per `docs/CARD_COVERAGE.md`: 100% covered, 1060 scenarios passing).
- 5 Sovereigns: Aureth, Sylvara, Morvath, Zephyrion, Luminara.
- 10 archetype decks (A–J), 2 per Sovereign.
- 5 AI levels, ladder tests pass.
- Pages: `/` (menu/match), `/catalog`, `/lab`.
- GitHub Pages workflow present (`.github/workflows/pages.yml`); `basePath` read from `PAGES_BASE_PATH`; `trailingSlash: true`; images unoptimized.

## Existing defects / gaps vs. production spec
Balance (BALANCE_REPORT.md, 2200 games, level-3 AI):
- Average match 19.9 turns (target 8–14). 0.0% wins before turn 8. 87.1% after turn 14.
- First-player advantage 61.5%.
- Draws 0.9%. Stalls 0. Turn-cap terminations 23.
- Sovereign win rates: Aureth 50.5, Sylvara 58.2, Morvath 57.4, Zephyrion 38.0, Luminara 43.8.
- Decks out of 45–55%: D Titanwood 66.6, F Veil of Silence 71.6, H Starbound Wardens 32.7; near: E 43.2, G 43.2, J 41.4.
- Weakest cards: Benediction 11.8% win-when-played, Hall of Dueling 30.6, Stellar Convergence 32.5, Stellar Nexus 34.0.
- Strongest: Thane of the Last Silence 82.1, Wailing Specter 77.8.

Presentation:
- `public/` holds only default Next.js SVGs. No card art, no audio, no fonts.
- No presentation-event layer; no VFX or audio system.
- UI is a single large `GameTable.tsx` (917 lines) plus `globals.css` (1304 lines); desktop-oriented. Not yet inspected in a browser.
- No `expansion` lore metadata beyond `expansion: string`; no region/faction/species fields.
- No world bible or style guide.
- No local persistence audit performed yet.

## Not yet done
Everything in the production spec beyond this baseline. See `docs/FINAL_PRODUCTION_REPORT.md` (not yet written) for outcomes.
