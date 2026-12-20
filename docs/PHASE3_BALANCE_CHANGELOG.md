# Phase 3 Balance Changelog — evidence-based iterations

Every balance change in Phase 3 followed the loop: **problem → evidence →
hypothesis → smallest change → re-simulation → comparison**. The full matrix
(25 decks × 26 opponents ÷ 2 = 325 pairs × 20 games = 6,500 games per run,
level-3 AI both sides, fixed seeds) was re-run after every round.

Baseline for this phase (docs/PHASE3_BASELINE.md §5): ten decks at 45.5–55.0%,
Sovereigns 48.2–53.2%, average 17.8 turns, 0% early wins.

---

## Round 1 — first Phase 3 matrix
**Measurement**: first full 25-deck matrix. Sylvara 65.1% pooled; Zephyrion
28.7% (below the 30% test floor). X6 Stalking Predators 82%, X9 Rot and
Renewal 77%, E Titanwood 78%.
**Changes**: Totem of the Wild Herd +1/+1 → +1/0; Worldseed Colossus heal 5→3;
Compost the Fallen 2E→3E (pre-emptive); Starlit Acolyte 1/2→1/3; Deferred
Judgement 3→4 damage; deck-list fixes for L and X10.
**Result**: X6 80%, X9 75%, Zephyrion 34%. Conclusion: card nerfs alone
insufficient — the engines were structural.

## Round 2 — the Guard fortress
**Evidence**: game traces showed Elder Treant's Guard on a 6/8 Reach body
funnelled every opposing attack into an unwinnable wall while vigilance titans
attacked for free.
**Changes**: Elder Treant Guard removed (Reach kept) — Guard is the Radiant
identity, not the Wilds one; Alpha of the Wild Pack 4/5→4/4; Titanwood list
made less greedy.
**Result**: E 76.7→71.5.

## Round 3 — identity correction + AI early pressure
**Evidence**: Wilds owned the best 2-drop body (3/2 Elk) — aggression is
Flame's identity; Astral pooled <35%.
**Changes**: Mossborn Elk 3/2→2/3; Zephyrion's Insight 1→2 damage to opposing
creatures (anti-wide tool); X6 list de-tuned; AI early-pressure attack mode
(a clearly superior board with a safe crackback must attack).
**Result**: X6 76.7→65.4, X3 31→45, Astral pooled 37.7%.

## Rounds 4–5 — deck and engine fixes
**Changes**: Direclaw Alpha 4/4→3/4; more engine cuts in X6/X9; Grave
Retribution recursion payoffs buffed (Rite of Second Death ≤3E→≤5E, Sepulcher
Gateway ≤1E→≤2E); Conclave Scribes/Bastion list fixes.
**Result**: H (aristocrats) 40→52; G 35→50; X9 stuck ~75.

## Round 6 — global pacing lever
**Evidence**: average 17.8 turns with 0% early wins — the format could not
close early; every slow engine profited.
**Change**: starting Health 27→25 (CFG + all five Sovereign defs).
**Result**: A 40→43; the wilds engines were unaffected — they win fast anyway.

## Round 7 — the Echo battery
**Evidence**: X9 trace: sacrifice outlets fuelled Verdant Awakening every two
turns; Dark Harvest (2 Echoes + draw for 2E) was the battery in every
sacrifice deck and had been a top-5 win-when-played card since Phase 2.
**Changes**: Dark Harvest 2 Echoes→1; Sunbloom Avatar 5/6→5/5.
**Result**: X9 unchanged (~75) — the echo economy has many sources
(Sovereign Strike, Fallen Presence, Altars). Documented as evidence for
Round 8.

## Round 8 — the alpha strike itself
**Changes**: Verdant Awakening team buff +1/+1 → +1/0 (token + Trample kept);
G/H/K/X4/X5 list rebuilds.
**Result**: G 35→51 (its deck was under-strength, fixed); X9 75→74 — barely.
Honest conclusion recorded: X9's strength is distributed across its whole
curve, not one card.

## Rounds 9–11 — Sovereign passive threshold
**Evidence**: Sylvara's Eternal Growth (+1/+1 on ≥5E summons) propped up four
of six Wilds decks (pooled 59–65%).
**Change**: threshold ≥5E → ≥6E (Round 9), then partial revert to ≥5E with
+1 Attack only (Round 12) after D (Living Swarm, a 5E-curve deck) collapsed.
**Also**: Ylva 7/7→6/6; Grove Nymph 2/3→2/2; Worldseed 7/8→6/8; Reaper of
Tithes once per turn; Standard-Bearer once per turn; Banner of the Order
4E→5E; Dawnguard Paladin 4/4→4/3; Dawnbringer 4/4→4/3; Dawnlance 4/3→3/3
(the Radiant lifelink curve made aggro winnable only 5% of the time).
**Result**: Sylvara pooled 59.8→54.5; X9 74→59–64; D recovered to ~40.

## Round 12 — freeze (final matrix)
**Final state** (docs/PHASE3_BALANCE_REPORT.md):
- Sovereigns: Aureth 45.2 · Sylvara 54.5 · Morvath 49.4 · Zephyrion 44.4 ·
  Luminara 53.2 — all inside a 45–55 band.
- Decks 40–65%; 17 of 25 decks inside 40–60%; no 0% matchup remaining
  (worst pairs at 5–10% with counterplay lines).
- Single vs dual-domain decks within ~2% pooled.
- Zero stalls; 12 turn-cap games of 6,500 (0.2%); draws 0.2%.
- Average 17.9 turns, early (<8) wins 0.0% — pacing remains the chronic
  known limitation (see below).

## Known limitations carried forward
1. **Pacing**: average match length ~18 turns; no pre-turn-8 victories. The
   27→25 Health test (Round 6) moved aggro only ~2 points. The next lever is
   attack-side (make blocking slightly less dominant), which is a Phase 4-scale
   engine change, not a tuning pass.
2. **Level-3 pilot bias**: Titanwood (E), Rot and Renewal (X9) and Dawn
   Crusade (N) sit above the band specifically under the level-3 heuristic
   pilot; the AI-level report shows the higher levels close part of that gap.
3. Radiant Crusade (N) at ~64% — its lifelink/anthem curve was reduced three
   times; further nerfs would erase the archetype's identity (knights that
   win through coordinated lifelink). Left as the strongest deck with
   documented, functioning counterplay (sweeps, edicts, out-scaling).
