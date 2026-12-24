# Phase 4 Implementation Report — Colored Echo Identities, Multicolor Deckbuilding, Graphical Stack and Combat UI Fixes

> Echoes of Eternity, Phase 4. This document reports what was implemented, the
> measured results, and the remaining limitations. Every number below comes
> from the automated suites and browser runs in this repository — nothing is
> projected or fabricated.

---

## 1. Summary of implementation

Phase 4 delivers four connected improvements on top of the Phase 3 codebase,
with zero regressions to the existing rules, content or deployment:

| Area | Delivered |
| --- | --- |
| **Echo identities** | Five colored Echo identities (one per Sovereign), deterministic color attribution for every generation source, a colored gem resource display, and full resource-invariant tests. Echoes remain a single shared pool — colors are origin markers, not spending restrictions (no colored mana). |
| **Multicolor deckbuilding** | Any combination of the five identities alongside one lead Sovereign; one authoritative legality implementation; backwards-compatible storage migration; redesigned deckbuilder with an interactive identity selector; seven new multicolor test decks; exhaustive combination tests (all 31 identity subsets). |
| **Graphical spell stack** | `StackPanel` now renders real spell cards layered in a pile (top card fully visible, gold "resolves first" highlight, depth badge, collapse for deep stacks) plus a dedicated non-card treatment for abilities/triggers/powers. Enter/resolve/counter animations, tap-to-inspect, preserved counter targeting — all driven by `GameState.stack`. |
| **Combat UI** | Enemy attack arrows now resolve their destination from the attacker's **actual controller** (the Phase 3 bug), arrows run edge-to-edge with visible arrowheads, attack arrows are solid orange-red vs dashed cyan-teal block arrows, and provisional human blocker assignments draw immediately from UI state without touching the rules engine. |

Quality gate at the end of the phase: **391/391 tests, TypeScript clean, ESLint clean, production build clean, GitHub Pages static export unchanged, zero console errors in browser verification.**

New/changed primary files: `src/lib/game/echo.ts` (new), `src/lib/game/combatArrows.ts` (new), `types.ts`, `core.ts`, `effects.ts`, `registry.ts`, `decks.ts`, `storage.ts`, `StackPanel.tsx`, `CombatOverlay.tsx`, `SovereignDisplay.tsx`, `DeckbuilderScreen.tsx`, `DeckViews.tsx`, `PlayScreen.tsx`, `AppProvider.tsx`, `catalog/page.tsx`, `GameTable.tsx`, plus three new test files and the `phase4.py` browser suite.

---

## 2. New Echo identity architecture

New module `src/lib/game/echo.ts` is the single owner of identity logic:

- `EchoId = 'flame' | 'wilds' | 'umbral' | 'astral' | 'radiant'` (in `types.ts`), with the stable order constant `ECHO_IDS`. **There is deliberately no Neutral Echo identity** — Neutral-origin Echoes fall back to the owner's lead Sovereign identity (rule §2.3.7).
- `ECHO_META` maps each identity to a display name, a refined high-contrast color (brighter than the domain base colors for legibility on the dark parchment UI: Flame `#ff8a5c`, Wilds `#7ddc8a`, Umbral `#b9a5f0`, Astral `#8fd8e8`, Radiant `#ffd76e`), a soft tint, a deep shade, and its Sovereign.
- `echoIdentitiesOfCard(def)` returns the card's **complete** identity: the optional `CardDef.echoIds` array when declared (the future-multicolor-card hook — no current card uses it, but legality, Echo attribution and the registry validator all already honor it), otherwise the domain. Neutral → `[]`.
- `echoIdentityOfSovereign(id)` / `leadEchoOf(s, player)` give each Sovereign exactly one primary identity (asserted one-to-one in tests).
- `PlayerState.echoColors: Record<EchoId, number>` is the color breakdown of the authoritative `echoes` total. It serializes, clones and reconciles by construction; `echoDistributionOk` is the invariant checker used by the tests.

`DomainId` and the card `domain` field are untouched — they remain the fictional/mechanical affiliation, and no deckbuilding or resource logic was moved onto them.

**Design constraint enforced everywhere (§2.2): Echo colors are NOT colored mana.** The total remains the sole payment value; any Echo pays any generic Echo cost; Ascendant Powers still cost exactly 4 Echoes of any mix; generation caps (2/turn) and storage (6) are unchanged. The color breakdown is purely descriptive accounting.

---

## 3. Echo generation and spending behavior

`gainEcho(s, player, n, reason, color?)` gained an optional identity parameter. Every generation site passes the correct one:

| Source (rule §2.3) | Implementation |
| --- | --- |
| Colored permanent | `applyEffect 'echo'` → `echoColorOfItem` → the source card's identity |
| Colored spell | same path — the spell's own `cardId` |
| Combat damage to a Sovereign | `damageSovereign` resolves the attacker perm → its identity (Neutral/token attackers → lead) |
| Fallen Presence | `destroyPerm` → the identity of the permanent that died |
| Sovereign passives | passive items carry the Sovereign id → that Sovereign's identity (identical to the owner's lead by construction) |
| Ascendant Powers | `kind: 'power'` → the acting player's Sovereign identity |
| Unattributable / Neutral | lead Sovereign identity fallback — never random |

Spending uses one deterministic policy (§2.6): spend the player's **lead identity first**, then the remaining identities in the stable documented order flame → wilds → umbral → astral → radiant. This is internal accounting only — `spendEcho` never rejects a payment the total can cover, and a failed spend leaves the distribution untouched. Verified by tests including "Ascendant Powers accept any four-Echo combination" over representative color mixes.

---

## 4. Deck identity model

- `TestDeck.identities?: EchoId[]` (and `CustomDeck.identities?: EchoId[]`). `deckIdentities(deck)` is the one resolver: declared set (validated, deduped, **lead-first normalized**) or, when absent, the lead Sovereign's identity. The lead identity can never be excluded.
- **One authoritative legality implementation** (§3.2): `validateDeck(cardIds, sovereignId, identities?)` + `cardLegalForIdentities(cardId, selected)`. A card is legal when its *complete* identity is selected or it is Neutral. All 40-card construction limits are preserved: exactly 40 cards, ≤3 copies (≤1 legendary), ≥24 identity cards (Neutral never counts), ≤16 Neutral. `DeckValidation` now also reports `perIdentity` counts and the illegal-card list so the UI can flag problems without duplicating rules. React components call these functions; none re-implements color logic.
- `MULTICOLOR_DECKS` (ids K–Q) are exported separately from `TEST_DECKS` so the ten original archetype decks — and the single-identity balance matrix built on them — stay byte-for-byte comparable (the main `BALANCE_REPORT.md` was regenerated during Phase 4 and is identical to the pre-phase file). The multicolor presets are offered to the **player** in Play (opponent list unchanged), matching "test configurations, not mandatory new default player decks".

---

## 5. Deck migration details

`parseDecks` (the only reader of saved decks) now migrates as it parses:

- Pre-Phase-4 decks (no `identities` field) **inherit the lead Sovereign's identity**.
- Declared identities are sanitized (unknown ids dropped, duplicates removed, canonical `ECHO_IDS` order, lead force-included first).
- Names, card lists, copy counts and `updatedAt` are preserved exactly — **nothing is deleted**. An illegal migrated deck is not "repaired": `validateDeck` returns an explanatory error naming the missing identity, and the deckbuilder keeps the offending cards in the list with a ⚠ flag (§3.5).
- The schema stays at `eoe:v1:` — the change is a strictly additive optional field, verified by round-trip tests (`storage.test.ts` + `deckIdentities.test.ts`).

## 6. Deckbuilder interface changes

- After picking the lead Sovereign, a new **identity bar** shows the summary (`MORVATH — LEAD SOVEREIGN · Selected identities: Umbral / Astral · Available cards: Umbral + Astral + Neutral`) and five interactive color chips. The lead chip is double-bordered, tagged `LEAD` and cannot be deselected; the others toggle freely — **any combination, no two-color cap**.
- The card pool filters through `cardLegalForIdentities` (Neutral always available); adding/removing an identity updates the pool immediately (measured in the browser: 48 → 84 → 198 → 162 cards).
- Deck statistics update live: total, identity count (min 24), Neutral count (max 16), per-identity copy chips, average cost, curve, type distribution, interaction count, synergy tags, and the full legality report with explicit reasons. Search, type/cost filters, inspection and copy limits all continue to work (verified in the browser suite).

---

## 7. Multicolor simulation results

`npm run simulate:multi` (`scripts/multicolor.sim.ts`) plays 1,372 level-3 AI games: every multicolor deck against all ten single-identity archetypes (70 pairings) plus all multicolor mirrors (28 pairings), and seven targeted synergy probes. Full tables: `docs/BALANCE_MULTICOLOR.md`. Headlines:

| Deck | Identities | Win rate (252 games) |
| --- | --- | --- |
| M — Dawnlight Grove | Wilds/Radiant | 48.0% |
| K — Starlit Legion | Flame/Astral | 47.2% |
| L — Ashen Toll | Umbral/Flame | 46.0% |
| P — Nightbloom Communion | Wilds/Umbral/Radiant | 42.9% |
| N — Rotgarden | Umbral/Wilds | 41.7% |
| Q — Concord of Realms | all five | 34.5% |
| O — Astral Bastion | Astral/Radiant | 33.7% |

- **Structural finding: multicolor deckbuilding is not dominant.** Pooled, the seven multicolor lists won 35.7% against the tuned single-identity archetypes. The two-color decks with coherent aggressive plans (K/L/M) land at 46–48% — competitive but not ahead; five-color "goodstuff" (Q) and the defensive control pile (O) underperform, mirroring the pre-existing weakness of tempo-control under the level-3 pilot (deck H's known band position). The wider card pool is a sidegrade that trades consistency for flexibility — the healthy outcome for a system without colored-mana restrictions.
- **No cards were nerfed.** The imbalance sources investigated were deck-list quality (first-draft multicolor lists vs archetypes tuned across the whole 2026 rework), not card power; the fix was tuning the *test decks* (documented in the balance changelog), never weakening content.
- Environment health: 0 stalls, 0.1% draws, first-player advantage 43.6% (vs ~61% single-identity baseline). The single-identity matrix was re-run and is unchanged.

## 8. Stack presentation changes

`StackPanel.tsx` was rebuilt as a graphical pile (§4):

- **Spell cards render as real cards** — the existing `CardFrame` battle variant at stack scale, with the card's own artwork, name, cost and stats. The **latest spell is on top**: rightmost, fully visible, gold ring + glow + a `resolves first` tag. Older items peek out from underneath with a 30 px overlap; a dashed `+N` edge marker collapses stacks deeper than five, a numeric badge shows the exact depth, and the pile auto-scrolls so the top card is always accessible.
- **Abilities, triggers and Ascendant Powers use a dedicated plaque** (kind badge, domain sigil, source-card name) — visually distinct from spell cards, never pretending to be cards, but occupying the same LIFO sequence (§4.4).
- **Animations**: cards fly in when cast (`stack-slot-in`), resolution lifts the top card away (`stack-resolve-out`), and countering shatters the targeted spell in red (`stack-counter-out`, driven by a `counteredUid` hint from GameTable so the counter animation is distinguishable from resolution). All are presentation-only; `GameState.stack` is the only data source — there is no separate visual stack.
- The battlefield **rift strip grows** while the stack is non-empty (136 px landscape / 112 px portrait) and collapses when empty, so priority windows never hide the stack and the battlefield keeps its space (verified: 0 px overflow, hand fully visible on all three viewport classes).

## 9. Card inspection integration

Tapping or long-pressing a stack item opens the **existing inspection system** (§4.3): spells and sourced abilities open the shared `CardInspector` (full artwork, name, costs, rules text, identity); Ascendant Power items open the acting Sovereign's details modal. Inspection is tap-based (no hover dependency), and it can never trigger counter targeting or a resolution — the tap handler only performs a counter when counter-targeting is explicitly active *and* the item is a valid target (highlighted with a pulsing orange ring and a `tap to counter` tag). Verified in the browser: tapping the stack item opens the inspector while the stack is untouched.

## 10. Combat arrow corrections

- **The bug (§5.1)**: `CombatOverlay` previously derived the destination Sovereign from the viewer's seat (`myId`), so enemy attackers' arrows pointed at the enemy's own Sovereign. **Fix**: arrow resolution moved into the pure `combatArrows()` module (`src/lib/game/combatArrows.ts`) — for a Sovereign-targeted attack the destination is `other(controllerOf(attacker.uid))`, resolved through the battlefield controller map GameTable passes in. Guard attacks point at the specific Guard. Data-level tests cover all required scenarios; the browser suite additionally **inspected the rendered SVG geometry** and confirmed: human attack arrow starts at the attacking card and ends at the AI Sovereign banner (dy = −69, upward), and the AI attack arrow ends at the **HUMAN** Sovereign banner (downward) — the exact case that was broken.
- **Geometry (§5.2)**: arrows now run edge-to-edge using center-to-rectangle-border intersection (they no longer cross card centers or overshoot rectangular cards), the endpoint is pulled back so the arrowhead tip lands on the target edge, and recomputation happens on every layout pass, twice after entry animations, on resize/scroll **and** through a `ResizeObserver` on the battlefield container — no fixed-timeout-only updates.
- **Visual identity (§5.3)**: attack arrows are solid warm orange-red (`#ff7043`, 3 px, stronger glow); block arrows are cyan-teal (`#56d4dd`, 2.4 px, dashed `8 5` with flow animation); provisional block arrows use a lighter cyan with a finer dash and a pending pulse. Both remain legible over the battlefield and never obscure card information (`pointer-events: none`).

## 11. Blocker arrow implementation

- `CombatOverlay` accepts `provisionalBlocks` (GameTable's `blockAssign`) alongside `GameState.combat.blocks` (§6.2). Provisional arrows are drawn from the same pure resolver — the UI never mutates game state to display them, and the actual blocking rules are not duplicated anywhere.
- Assigning a blocker draws the arrow **immediately** (verified in-browser: `.block-path-provisional` present right after the tap); changing an assignment swaps the arrow; removing it clears the arrow; confirming converts provisional → confirmed **without a gap or duplicate** (the confirm dispatch and the provisional clear land in one React commit, and the overlay's change-detection now includes the provisional flag — an early-run browser check caught exactly this stale-cache bug and it was fixed). AI-declared blockers render through the confirmed path, and all arrows disappear when combat ends (verified between combats; unit-proven for `combat === undefined`).
- Illegal combinations never draw: arrows are skipped for creatures no longer on the battlefield, non-combat creatures and cancelled assignments.

---

## 12. Automated test results

| Suite | Result |
| --- | --- |
| Full `npm test` | **391/391 passed** (20 files; baseline was 331 — 60 new tests, none removed or weakened) |
| `echoColors.test.ts` (new, 25 tests) | identity metadata, one-Sovereign-one-identity, card identity derivation, future-multicolor support, generation attribution for every §2.3 rule (colored/neutral creatures and spells, Sovereign Strike, Fallen Presence, passives, died-triggers, blocking deaths), cap/storage invariants, deterministic spend policy, partial-spend preservation, failed-spend immutability, 4-Echo power combinations, structuredClone + JSON round-trips, full AI-driven games reconciled **at every step**, simulation determinism |
| `deckIdentities.test.ts` (new, 20 tests) | all 31 identity combinations (5/10/10/5/1), original ten decks unchanged, legacy migration, lead-force-include, no extra Sovereign powers for secondary identities, out-of-pool illegality with named errors, Neutral counting, copy/legendary limits, future multicolor cards requiring ALL identities, the seven new decks' legality, an AI-driven multicolor game, storage round-trips and illegal-migration preservation, pool filtering |
| `combatArrows.test.ts` (new, 15 tests) | all 12 required regression scenarios (human/AI Sovereign attacks, Guard attacks, human/AI blockers, multiple attackers and blockers, reassignment, removal, confirmation dedupe, combat completion) plus dead-creature skips and key stability |
| Pre-existing suites | engine, interactions, regression, property, seats, stress, content, lore, cards.auto (200), sovereigns.auto, deckStats, balance, sims, ai, storage, tokens, art — all green, unmodified |
| TypeScript / ESLint / build | clean, clean, clean (static export identical route set) |

## 13. Browser verification

`scripts/e2e/phase4.py` (Playwright + Chromium, touch enabled, against the production `out/` export) — **all checks passed, zero console/page errors**, 24 evidence screenshots (JPEG) in `scripts/e2e/p4-shots/`:

- Deckbuilder: five identities offered; single → 48-card pool; +Astral → 84; all five → 198; removing → 162 (immediate both ways); lead chip locked and distinguished; summary text correct; search intact; a 40-card two-color probe deck built through the UI and saved (legal verdict shown).
- Match (probe deck vs AI, auto-pass off for determinism): empty-stack state compact; the cast spell rendered as a real card with "resolves first"; the summoned trigger rendered as a plaque; tap-inspection opened the card inspector; colored Echo gems lit (1 gem = 1 echo, Umbral-tinted gradient confirmed via computed styles) with the `(Umbral 1)` breakdown; deep stack (trigger + Observatory ability) showed two layered items with the ability on top; human attack arrow geometry verified against DOM rects; AI attack arrow verified to target the human Sovereign; provisional block arrow appeared on assignment and converted to confirmed on confirm; arrows cleared between combats.

## 14. iPad verification

Viewport emulation (no physical iPad available — same limitation as Phase 3, documented in `docs/BROWSER_VERIFICATION.md`):

| Viewport | Overflow | Hand/action bar | Graphical stack | Console errors |
| --- | --- | --- | --- | --- |
| 1194×834 (iPad landscape) | 0 px | fully visible (0 px over) | renders, rift opens | 0 |
| 834×1194 (iPad portrait) | 0 px | fully visible | renders (64 px stack cards) | 0 |
| 1440×900 (desktop) | 0 px | fully visible | renders | 0 |

Safari-specific behavior (safe-area insets on notched devices, momentum scrolling) remains unverified without real hardware.

## 15. Remaining limitations

- **Multicolor list quality**: O (Astral Bastion, 33.7%) and Q (Concord, 34.5%) sit below the 40% watch line — consistent with the documented level-3-pilot weakness for control archetypes, but further list tuning (or higher-level piloting) is future work. No card changes were made; the structural question ("does multicolor dominate?") is answered **no**.
- **Physical device testing** was not possible; all iPad checks are viewport emulation.
- The stack's exit animations are heuristic at the UI layer (a removal matching `counteredUid` animates as "countered", any other removal as "resolved"); in the rare case a countered spell is simultaneously the top of the stack the treatments coincide, which is visually indistinguishable in practice.
- Counter-arrow e2e coverage is indirect: counter *targeting* (highlight + tap-to-counter) is exercised by the stack checks and unit tests, but the browser run did not stage a full counter-vs-counter exchange (timing-dependent against the live AI).
- Deep stacks beyond two items were verified at the data/component level and via the depth-collapse UI (`+N` marker, auto-scroll), not via a staged 3+ item browser screenshot.
