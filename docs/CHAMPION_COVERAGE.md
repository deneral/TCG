# Champion Test Coverage Report (The Five Realms core set)

> Generated automatically by `npm run report:coverage`. Any creature card can be a Champion; this report summarizes the eligible pool.

## Summary

| Metric | Value |
| --- | --- |
| Eligible Champion creatures | 152 |
| With activated abilities (Champion-zone usable) | 15 |
| With static/passive effects (always active) | 2 |

Every creature is exercised as a Champion by the sovereignRules suite (game creation smoke test); ability- and static-bearing creatures are additionally verified through enumeration, activation, exhaustion, once-per-turn tracking and immunity scenarios, plus the avatar/prismatic matchup matrix (both seats, seeded, level-3 AI).

## Champion-relevant creatures

| Card | Colors | Activated abilities | Static |
| --- | --- | --- | --- |
| Koreth, Avatar of War (EMB-C021) | ember | Ashen Onslaught | — |
| Thornmane Alpha (VRD-C014) | verdant | — | yes |
| Alpha of the Wild Pack (VRD-C017) | verdant | — | yes |
| Ylva, Avatar of the Wild (VRD-C020) | verdant | Call of the Wild | — |
| Thane of the Last Silence (UMB-C020) | umbral | Harvest of Silence | — |
| Echo of Eternity (ARC-C020) | arcane | Astral Insight | — |
| Lumen, Avatar of Dawn (RAD-C022) | radiant | Light of Dawn | — |
| Kaelis, Emberroot Warleader (MUL-EV-C01) | ember/verdant | Warleader’s Banner | — |
| Morrigane, the Ashen Toll (MUL-EU-C01) | ember/umbral | Ashen Tithe | — |
| Vesperion, the Starlit Flame (MUL-EA-C01) | ember/arcane | Starfire | — |
| Aurelian, the Dawning Flame (MUL-ER-C01) | ember/radiant | Solar Blessing | — |
| Vessaly, the Rotgarden Matron (MUL-VU-C01) | verdant/umbral | Rotgarden Regrowth | — |
| The Nightbloom Heart (MUL-VU-C02) | verdant/umbral | Nightbloom Communion | — |
| Aurvane, the Dawnlight Hart (MUL-VR-C01) | verdant/radiant | Blessing of Dawn | — |
| Seraphelle, the Twilight Judge (MUL-UR-C01) | umbral/radiant | Final Verdict | — |
| Seraphel, the Warden Star (MUL-AR-C01) | arcane/radiant | Aegis of Stars | — |
| Ilyara, Concord of Realms (MUL-AR-C02) | arcane/radiant | Harmony of Realms | — |
