# Visual Style Guide — Echoes of Eternity: The Shattered Realms

Source of truth for color, type, card frame, UI and artwork. Tokens live in `src/lib/design/tokens.ts` (mirrored in `src/app/tokens.css`, kept in sync by a test). World context: `docs/SHATTERED_REALMS_WORLD_BIBLE.md`.

## 1. Principles
1. **Dark-fantasy realism, controlled light.** One strong light source per image; accents glow, surfaces do not.
2. **Five material palettes, one world.** Each domain owns a palette and a set of materials; shared elements (frame geometry, type, iconography) never change.
3. **Readability first.** Rules text stays at ≥12 px at iPad size and ≥4.5:1 contrast on its surface. Ornament never sits behind text.
4. **Restraint.** No glassmorphism, no generic gradients, no oversized rounded dashboard panels, no random sigils, no stacked bloom.
5. **The battlefield is the interface.** Chrome recedes; cards, creatures and effects carry the screen.

## 2. Color
Domain tokens (hex). `text` is placed on `surface`.

| Domain | base | surface | frame | accent | material | glow | text |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Flame | #1a0a08 | #2b110d | #8a2f1f | #e2543e | #6e5a50 | #ff9a3c | #f5e6d6 |
| Wilds | #0a140c | #12261a | #3b6b3f | #58b368 | #7a5c3a | #b6e07a | #e6efdb |
| Umbral | #0d0a14 | #1a1426 | #5d5282 | #9b8ec4 | #b9bcc8 | #7fe0c8 | #e8e4f0 |
| Astral | #070d1a | #0f1b32 | #3a5a8a | #7fc4c9 | #c8d4e0 | #9fe8ff | #e0ecf5 |
| Radiant | #14100a | #251c0f | #a8873a | #f0d48a | #f4ecd8 | #ffe9a8 | #f8f1de |
| Neutral | #141110 | #1e1a16 | #7a6340 | #b0a58c | #a8773e | #d8c9a0 | #e8dcc0 |

Materials: Flame — forged metal, basalt, slag. Wilds — bark, stone, moss, natural pigment. Umbral — bone, aged silver, violet-black. Astral — silvered glass, brass, geometric line-work. Radiant — polished metal, ivory, warm gold. Neutral — ancient stone, bronze.

Global palette (existing): obsidian stone `--bg-*`, aged gold `--gold*`, parchment ink `--ink*`, Essence `--essence`, Echo `--echo`, damage `--hp` (see `globals.css`).

Verified in tests: every domain's text on surface ≥ 4.5:1; accents on base ≥ 3:1; rarity gems on every surface ≥ 3:1.

## 3. Typography
| Role | Face | Fallbacks | Use |
| --- | --- | --- | --- |
| Display | Cinzel | Palatino, Georgia | titles, card names, domain names |
| Rules | Source Serif 4 | Palatino, Georgia | rules text, flavor (italic), long copy |
| UI | Inter | system-ui | numbers, labels, buttons |

Faces are to be self-hosted (`@fontsource/*`, no network at play time) when the UI is rebuilt in Phase 3. Until then the fallback stacks apply. Scale at 1× iPad landscape: card name 15, rules 12, stat 20, cost 18, label 12, body 16, title 28, hero 44.

## 4. Spacing, shape, motion
- 4 px grid; steps 0·4·8·12·16·24·32·48·64.
- Minimum touch target 44 px. Radius: card 10, panel 12, button 8.
- Motion: fast 120, base 220, slow 420, cinematic 900 ms. `prefers-reduced-motion` collapses all durations to 0. Easing `cubic-bezier(0.22,1,0.36,1)` for entrances.

## 5. Card frame
One geometry for all cards; the domain changes material and ornament.

```
┌──────────────────────────────┐
│ (cost)  CARD NAME            │  title band: cost gem at left; name Cinzel 15
│ ┌──────────────────────────┐ │
│ │      ILLUSTRATION        │ │  5:3 window, 800×480; frame overlaps edges 4 px
│ └──────────────────────────┘ │
│  Type · Subtype      ◆ rarity│  type line + rarity gem
│  Rules text (Source Serif 12)│  max 5 lines at 12 px; keyword glyphs inline
│  Flavor (italic, dimmer)     │  hidden on small battlefield cards, kept in inspector
│  [ATK]                [HP]   │  creatures only; large numerals, high contrast plate
└──────────────────────────────┘
```
- **Cost:** Essence gem at top-left; Echo cost as a second, cyan gem beneath it.
- **Domain treatment:** Flame — riveted dark metal, ember inlay. Wilds — carved wood and stone with root ornament. Umbral — bone and aged silver, thin violet line. Astral — silvered glass with constellation line-work. Radiant — polished metal and ivory, restrained gold. Neutral — bronze and stone.
- **Rarity:** gem color and border weight (2/2/3/4 px). **Legendary** (Avatars and other mythic cards) adds a foil edge and a thicker title band; it never reduces text area.
- **Never** place ornament behind rules text. Keyword glyphs are 14 px minimum.

## 6. Artwork specification
**Status:** 0 of 198 commissioned illustrations exist. The repository ships a procedural SVG plate per domain (`CardArtwork.tsx`) as an interim fallback; it is a placeholder, not finished art. `CardArtwork` already loads `public/art/<cardId>.webp` over the plate when the file exists and hides it on error (works under the GitHub Pages `basePath`).

| Item | Spec |
| --- | --- |
| Delivery file | `public/art/<cardId>.webp`, 800×480 (5:3), quality 82, ≤ 120 KB |
| Master | 1600×960 PNG/PSD kept outside the repo |
| Thumbnails | optional `<cardId>@0.5.webp` at 400×240 for hand/board |
| Safe area | keep focal point inside the central 70%; the frame covers 4 px each edge |
| Brief | `lore.ts → CARD_LORE[id].art` (v1: subject, composition, key props) |
| Manifest | `npm run report:art` writes `docs/ART_MANIFEST.md` (brief, file, status for every card) |
| Rights | original or licensed work only; record the source in the commit message; no real people, no existing IP, no reproductions of artworks |

Each illustration needs a clear focal point, distinct composition, consistent lighting direction with the domain's palette, controlled detail and no text. Do not reuse an image between cards unless they depict the same thing; do not recolor one image for another card.

**Art briefs** are v1 drafts generated from card names, types and the world bible. An art director should refine them before commissioning.

## 7. Iconography
- Domain sigils (existing `DomainDef.sigil`), type emblems (Creature, Temple, Relic, Miracle, Intervention, Ritual) and keyword glyphs share a 2 px stroke on a 24 px grid.
- Essence = warm gold drop, Echo = cyan resonance ring, Health = red heart-gem. Never swap these.

## 8. UI patterns (applied in Phase 3)
- Landscape layout: opponent top, battlefield center (≥ 60% of height), player bottom; hand as a fan along the bottom edge; contextual actions in a right rail.
- Selection = lift 12 px + accent-colored edge glow at ≤ 40% alpha. No hover-only affordances.
- Panels are flat stone with a 1 px `--gold-line` rule; no blur-heavy surfaces.

## 9. VFX and audio hooks
`DOMAIN_TOKENS[domain].particles` (dark → bright) and `.glow` drive particle and light effects. Domain sound identities are defined in the Phase 5 brief: Flame heavy impacts and fire; Wilds organic movement and ambience; Umbral low spectral textures; Astral crystalline tones and pulses; Radiant metallic resonance and restrained choir.
