# Browser verification (Phase 3)

> **iPhone-landscape addendum (Phase 6)**: a dedicated compact match layout
> ships for phone-class landscape viewports (wide but ≤ 480 CSS px tall —
> iPhone SE 568×320 through iPhone Pro Max 932×430; iPads are ≥ 768 px tall
> and keep the full layout). It is selected purely by media queries + a
> `useLayoutMode()` hook: slim 34 px header, two battlefield rows with
> ~60 px battle cards, round-portrait Champion plaques, a floating spell-stack
> overlay (absolute, `z-index 34`, never pushes layout), a tighter hand fan
> and a 30 px action strip — zero vertical overflow at 852×390 and 568×320.
> **Every card is magnifiable**: press-and-hold ≥ 220 ms opens the CardPeek
> overlay (a large viewport-sized card with live stats, release or slide to
> close), and holding past the long-press threshold promotes to the full
> pinned inspector — hand cards, battlefield creatures, temple/rite wafers,
> stack spells and both Champion plaques all support it. A one-time,
> non-interactive coach chip (`pointer-events: none`, top-right, opacity
> breathe) introduces the gesture and can never swallow a card press; the
> first magnification dismisses it, and it fades after 12 s.
>
> `scripts/e2e/phase6.py` verifies all of this live on the static export at
> 852×390 and 568×320 (plus a 1194×834 control that must stay `wide` and
> not arm magnify): 64 checks — layout-mode selection, header/plaque/card
> compaction, fit metrics (no horizontal overflow, action strip and hand
> fully inside the short viewport), the coach lifecycle, hold-to-magnify on
> a hand card, a Sovereign plaque ("Champion — command zone"), a stack spell
> and a battlefield creature (correct card name each time), long-press
> promotion to the inspector, the magnified card fitting the SE viewport,
> and the **fast Essence curve read live from the plaque across own turns
> 1–5 (1, 2, 3, 5, 7)** — all passed with zero console errors. Screenshots
> live in `scripts/e2e/p6-shots/`. Two phone-layout regressions were found
> and fixed during that run: the redundant "no forces" hint collided with
> the tiny zone label in collapsed empty rows (hint now hidden at phone
> sizes), and the first card could cover the zone label (a slim 9 px label
> band is now reserved above the cards).

> **Phase 4 addendum**: `scripts/e2e/phase4.py` extends this infrastructure with
> interactive verification of the colored Echo display, the identity selector
> (single/two/five color), the graphical card stack (empty / spell card /
> trigger plaque / deep stack / inspection), and the combat arrows — including
> geometry inspection of the rendered SVG paths (attack edge-to-edge, AI arrows
> targeting the human Sovereign, provisional and confirmed block arrows).
> All Phase 4 checks passed on iPad landscape 1194x834, iPad portrait 834x1194
> and desktop 1440x900 with zero console errors; screenshots live in
> `scripts/e2e/p4-shots/` and results in `docs/PHASE4_IMPLEMENTATION_REPORT.md`.

Method: Playwright + Chromium against the static export (`out/`), touch input enabled. **No physical iPad was available**; every result below is from tablet viewport emulation (iPad CSS sizes), not real hardware. Safari-specific behavior (safe-area insets on notched devices, momentum scrolling, on-screen browser chrome) is therefore unverified.

Reproduce: `npm run build`, then `scripts/e2e/serve-and-run.sh scripts/e2e/sweep.py` (serves `out/` on :8123 for the duration). Other scripts: `tour.py` (screens), `builder.py` (build, save, reload), `touch.py` (tap-to-arm, tap-to-play, long-press), `result.py` (concede, result, history), `sub.py` + `fonts.py` (GitHub Pages sub-path; serve a copy of `out/` under `/echoes-of-eternity/` on :8124).

## Results (this build)
| Check | Result |
| --- | --- |
| Viewports 1024×768, 1194×834, 1366×1024, 768×1024, 834×1194, 1024×1366 | no horizontal overflow on menu, play, decks, settings, builder, collection or match |
| Touch targets under 40 px on those screens | none after the menu-link fix |
| Hand never clipped by the viewport bottom | 0 px over on all six sizes |
| Two-step play (tap lifts + Play button, second tap casts) | works; card leaves hand |
| Long-press inspection | opens the inspector |
| Deckbuilder: pick Sovereign, add cards, save, reload | deck persisted and listed |
| Match history after concede | recorded, survives reload |
| Direct navigation / refresh of `#/settings`, `#/builder/new`, `/catalog/`, `/lab/` under `/echoes-of-eternity/` | all load, 0 failed requests |
| Self-hosted fonts (Cinzel, Source Serif 4, Inter) | woff2 served 200 from the sub-path |
| Console/page errors | none |

## Known gaps
- Real-device testing (Safari on iPad / iPhone) not done; iPhone-landscape
  results are viewport emulation, and iOS system long-press callouts are
  suppressed in CSS (`-webkit-touch-callout`) but unverified on hardware.
- Drag-and-drop from hand to battlefield is not implemented; tap-to-arm and tap-to-play cover the required interaction. Dragging is a Phase 4 candidate together with card-flight animations.
- Audio settings are saved but there is no audio engine yet (Phase 5).
- Frame-rate and memory were not measured (Phase 7).
