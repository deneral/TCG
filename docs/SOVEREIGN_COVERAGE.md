# Sovereign Test Coverage Report (Phase 5)

> Generated automatically by `npm run report:coverage`. Since Phase 5 any creature card can be a Sovereign; this report summarizes the eligible pool.

## Summary

| Metric | Value |
| --- | --- |
| Eligible Sovereign creatures | 103 |
| With activated abilities (Sovereign-zone usable) | 12 |
| With static/passive effects (always active) | 1 |

Every creature is exercised as a Sovereign by the sovereignRules suite (game creation smoke test); ability- and static-bearing creatures are additionally verified through enumeration, activation, exhaustion, once-per-turn tracking and immunity scenarios, plus the avatar/prismatic matchup matrix (both seats, seeded, level-3 AI).

## Sovereign-relevant creatures

| Card | Colors | Activated abilities | Static |
| --- | --- | --- | --- |
| Koreth, Avatar of War (WAR-C16) | flame | Ashen Onslaught | — |
| Alpha of the Wild Pack (NAT-C10) | wilds | — | yes |
| Ylva, Avatar of the Wild (NAT-C16) | wilds | Call of the Wild | — |
| Thane of the Last Silence (DEA-C16) | umbral | Harvest of Silence | — |
| Echo of Eternity (AST-C12) | astral | Astral Insight | — |
| Lumen, Avatar of Dawn (RAD-C16) | radiant | Light of Dawn | — |
| Vesperion, the Starlit Flame (MUL-C01) | flame/astral | Starfire | — |
| Morrigane, the Ashen Toll (MUL-C02) | umbral/flame | Ashen Tithe | — |
| Aurvane, the Dawnlight Hart (MUL-C03) | wilds/radiant | Blessing of Dawn | — |
| Vessaly, the Rotgarden Matron (MUL-C04) | umbral/wilds | Rotgarden Regrowth | — |
| Seraphel, the Warden Star (MUL-C05) | astral/radiant | Aegis of Stars | — |
| The Nightbloom Heart (MUL-C06) | wilds/umbral/radiant | Nightbloom Communion | — |
| Ilyara, Concord of Realms (MUL-C07) | flame/wilds/umbral/astral/radiant | Harmony of Realms | — |
