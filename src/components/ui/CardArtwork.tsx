'use client';

import type { CardDef, CardType, DomainId } from '@/lib/game/types';
import { DOMAIN_THEMES, TYPE_ICON, artRand, seedFromId } from './tokens';
import { artUrl, hasArt } from '@/lib/design/art';

// ============================================================
// CardArtwork — procedural illustration system.
// Every card gets a deterministic, domain-specific scene:
// layered silhouettes of the domain's architecture/terrain under
// its characteristic sky, with ambient motes and a type emblem.
// The art communicates DOMAIN + TYPE identity (never a misleading
// depiction of a specific creature); it is seeded by card id so
// all 189 cards are unique yet visually coherent per domain.
// ============================================================

const W = 200;
const H = 120;

/** Round to 2 decimals — keeps SSR and client SVG attributes identical. */
const fx = (n: number): number => Math.round(n * 100) / 100;

function ridgePath(
  rand: () => number,
  y: number,
  amp: number,
  segments = 7,
): string {
  const step = W / segments;
  let d = `M0 ${H} L0 ${y}`;
  for (let i = 0; i <= segments; i++) {
    const x = i * step;
    const yy = y + (rand() - 0.5) * amp;
    d += ` L${x.toFixed(1)} ${Math.max(4, Math.min(H - 6, yy)).toFixed(1)}`;
  }
  d += ` L${W} ${H} Z`;
  return d;
}

function spirePath(rand: () => number, baseY: number, count: number, style: 'gothic' | 'ziggurat'): string {
  let d = `M0 ${H} L0 ${baseY}`;
  const step = W / count;
  for (let i = 0; i < count; i++) {
    const x0 = i * step;
    const x1 = x0 + step;
    if (style === 'gothic') {
      const peak = baseY - (14 + rand() * 26);
      d += ` L${(x0 + step * 0.18).toFixed(1)} ${baseY} L${(x0 + step * 0.5).toFixed(1)} ${peak.toFixed(1)} L${(x1 - step * 0.18).toFixed(1)} ${baseY}`;
    } else {
      const top = baseY - (10 + rand() * 16);
      d += ` L${(x0 + step * 0.2).toFixed(1)} ${baseY} L${(x0 + step * 0.3).toFixed(1)} ${top.toFixed(1)} L${(x1 - step * 0.3).toFixed(1)} ${top.toFixed(1)} L${(x1 - step * 0.2).toFixed(1)} ${baseY}`;
    }
  }
  d += ` L${W} ${H} Z`;
  return d;
}

function treePath(rand: () => number, baseY: number, count: number): string {
  let d = `M0 ${H} L0 ${baseY}`;
  const step = W / count;
  for (let i = 0; i < count; i++) {
    const x0 = i * step;
    const x1 = x0 + step;
    const trunkX = x0 + step * (0.3 + rand() * 0.4);
    const h = 16 + rand() * 26;
    const w = step * (0.22 + rand() * 0.2);
    d += ` L${trunkX.toFixed(1)} ${baseY} L${trunkX.toFixed(1)} ${(baseY - h).toFixed(1)}`;
    d += ` L${(trunkX + w / 2).toFixed(1)} ${(baseY - h - 6 - rand() * 8).toFixed(1)}`;
    d += ` L${(trunkX - w / 2).toFixed(1)} ${(baseY - h - 6 - rand() * 8).toFixed(1)}`;
    d += ` L${trunkX.toFixed(1)} ${(baseY - h).toFixed(1)} L${trunkX.toFixed(1)} ${baseY}`;
    d += ` L${x1.toFixed(1)} ${baseY}`;
  }
  d += ` L${W} ${H} Z`;
  return d;
}

function motes(rand: () => number, color: string, n: number, rMin: number, rMax: number, maxY = H): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  for (let i = 0; i < n; i++) {
    out.push(
      <circle
        key={i}
        cx={(rand() * W).toFixed(1)}
        cy={(rand() * maxY).toFixed(1)}
        r={(rMin + rand() * (rMax - rMin)).toFixed(2)}
        fill={color}
        opacity={(0.25 + rand() * 0.6).toFixed(2)}
      />,
    );
  }
  return out;
}

function domainScene(domain: DomainId, rand: () => number): React.ReactNode {
  const t = DOMAIN_THEMES[domain];
  const layers: React.ReactNode[] = [];

  // sky
  layers.push(
    <rect key="sky" x="0" y="0" width={W} height={H} fill={`url(#sky-${domain})`} />,
  );

  // celestial orb + halo (size and brightness vary per card)
  const ox = fx(30 + rand() * 140);
  const oy = fx(14 + rand() * 20);
  const orbR = fx(5 + rand() * 4);
  layers.push(
    <g key="orb">
      <circle cx={ox} cy={oy} r={fx(orbR * 3.6)} fill={t.orb} opacity="0.08" />
      <circle cx={ox} cy={oy} r={fx(orbR * 1.8)} fill={t.orb} opacity="0.14" />
      <circle cx={ox} cy={oy} r={orbR} fill={t.orb} opacity="0.9" />
    </g>,
  );

  // per-card silhouette style for the near layer
  const nearStyle = rand() < 0.5 ? 'ziggurat' : 'gothic';

  switch (domain) {
    case 'ember': {
      // volcanic ridges + lava glow + embers (intensity varies)
      layers.push(
        <g key="l1">
          <path d={ridgePath(rand, fx(52 + rand() * 14), 14 + rand() * 16, 6 + Math.floor(rand() * 4))} fill={t.layers[0]} />
        </g>,
        <g key="lava">
          <ellipse cx={fx(40 + rand() * 120)} cy={H - 4} rx={fx(60 + rand() * 70)} ry={fx(10 + rand() * 12)} fill={t.orb} opacity={fx(0.12 + rand() * 0.12).toString()} />
        </g>,
        <g key="l2">
          <path d={ridgePath(rand, fx(76 + rand() * 14), 14 + rand() * 12, 7 + Math.floor(rand() * 4))} fill={t.layers[1]} />
          <path d={`M${(20 + rand() * 40).toFixed(0)} ${H} L${(30 + rand() * 30).toFixed(0)} 96 L${(60 + rand() * 40).toFixed(0)} ${H}`} fill={t.orb} opacity={fx(0.18 + rand() * 0.14).toString()} />
        </g>,
        <g key="l3">
          <path d={spirePath(rand, 104, 3 + Math.floor(rand() * 3), nearStyle)} fill={t.layers[2]} />
        </g>,
        ...motes(rand, t.mote, 8 + Math.floor(rand() * 12), 0.6, 1.6, 70).map((m, i) => <g key={`m${i}`}>{m}</g>),
      );
      break;
    }
    case 'verdant': {
      // forest canopies + great tree silhouettes (density varies)
      const rows = 6 + Math.floor(rand() * 3);
      layers.push(
        <g key="l1">
          <path d={ridgePath(rand, fx(50 + rand() * 16), 10 + rand() * 10)} fill={t.layers[0]} />
        </g>,
        <g key="l2">
          <path d={treePath(rand, fx(80 + rand() * 14), rows)} fill={t.layers[1]} />
        </g>,
        <g key="l3">
          <path d={treePath(rand, 112, 3 + Math.floor(rand() * 2))} fill={t.layers[2]} />
          {rand() < 0.45 ? (
            <path
              d={`M${fx(80 + rand() * 40)} ${H} L${fx(84 + rand() * 40)} 30 a8 8 0 0 1 16 0 L${fx(120 + rand() * 40)} ${H} Z`}
              fill={t.layers[1]}
            />
          ) : null}
        </g>,
        ...motes(rand, t.mote, 7 + Math.floor(rand() * 8), 0.6, 1.4, 60).map((m, i) => <g key={`m${i}`}>{m}</g>),
      );
      break;
    }
    case 'umbral': {
      // gothic spires + tombs + wisp-lights (moon phase varies)
      if (rand() < 0.4) {
        layers.push(
          <circle key="cr" cx={ox} cy={oy} r={orbR} fill={t.layers[0]} opacity="0.9" />,
        );
      }
      layers.push(
        <g key="l1">
          <path d={ridgePath(rand, fx(52 + rand() * 12), 12 + rand() * 12)} fill={t.layers[0]} />
        </g>,
        <g key="l2">
          <path d={spirePath(rand, fx(86 + rand() * 12), 4 + Math.floor(rand() * 4), 'gothic')} fill={t.layers[1]} />
        </g>,
        <g key="l3">
          <path d={spirePath(rand, 112, 3 + Math.floor(rand() * 3), 'gothic')} fill={t.layers[2]} />
        </g>,
        ...motes(rand, t.mote, 6 + Math.floor(rand() * 8), 0.7, 1.8, 80).map((m, i) => <g key={`m${i}`}>{m}</g>),
      );
      break;
    }
    case 'arcane': {
      // orrery rings + constellations + observatory domes (ring count varies)
      const nRings = rand() < 0.5 ? 2 : 3;
      layers.push(
        <g key="rings">
          {Array.from({ length: nRings }).map((_, i) => (
            <circle
              key={i}
              cx={ox}
              cy={oy}
              r={fx(28 + i * (8 + rand() * 6))}
              fill="none"
              stroke={t.accent}
              strokeWidth={fx(0.6 + rand() * 0.4)}
              opacity={fx(0.3 + rand() * 0.3).toString()}
              transform={`rotate(${(rand() * 40 - 20).toFixed(1)} ${ox} ${oy})`}
            />
          ))}
        </g>,
        <g key="l1">
          <path d={ridgePath(rand, fx(54 + rand() * 12), 10 + rand() * 8)} fill={t.layers[0]} />
        </g>,
        <g key="l2">
          <path d={spirePath(rand, fx(88 + rand() * 14), 4 + Math.floor(rand() * 3), 'ziggurat')} fill={t.layers[1]} />
          <path d={`M${fx(30 + rand() * 60)} 96 a12 12 0 0 1 24 0 Z`} fill={t.layers[1]} />
        </g>,
        <g key="l3">
          <path d={ridgePath(rand, 112, 8, 10 + Math.floor(rand() * 4))} fill={t.layers[2]} />
        </g>,
        ...motes(rand, t.mote, 10 + Math.floor(rand() * 10), 0.5, 1.2, 55).map((m, i) => <g key={`m${i}`}>{m}</g>),
      );
      break;
    }
    case 'radiant': {
      // sun rays + monumental colonnades (ray and column counts vary)
      const cxr = fx(30 + rand() * 140);
      const nRays = 5 + Math.floor(rand() * 4);
      layers.push(
        <g key="rays" opacity={fx(0.16 + rand() * 0.12).toString()}>
          {Array.from({ length: nRays }).map((_, i) => {
            const a = (Math.PI * 2 * i) / nRays + rand() * 0.3;
            return (
              <line
                key={i}
                x1={fx(cxr)}
                y1={16}
                x2={fx(cxr + Math.cos(a) * 160)}
                y2={fx(16 + Math.abs(Math.sin(a)) * 160)}
                stroke={t.orb}
                strokeWidth="1.4"
              />
            );
          })}
        </g>,
        <g key="l1">
          <path d={ridgePath(rand, 64, 10)} fill={t.layers[0]} />
        </g>,
        <g key="l2">
          <path d={spirePath(rand, 96, 6, 'ziggurat')} fill={t.layers[1]} />
        </g>,
        <g key="l3">
          {/* colonnade */}
          {(() => {
            let d = `M0 ${H} L0 104`;
            const cols = 6 + Math.floor(rand() * 4);
            const step = W / cols;
            for (let i = 0; i < cols; i++) {
              const x0 = i * step;
              d += ` L${(x0 + step * 0.22).toFixed(1)} 104 L${(x0 + step * 0.22).toFixed(1)} ${88 - rand() * 4} L${(x0 + step * 0.5).toFixed(1)} ${84 - rand() * 6} L${(x0 + step * 0.78).toFixed(1)} ${88 - rand() * 4} L${(x0 + step * 0.78).toFixed(1)} 104`;
            }
            d += ` L${W} ${H} Z`;
            return <path d={d} fill={t.layers[2]} />;
          })()}
        </g>,
        ...motes(rand, t.mote, 6 + Math.floor(rand() * 6), 0.6, 1.3, 50).map((m, i) => <g key={`m${i}`}>{m}</g>),
      );
      break;
    }
    default: {
      // neutral: crossroads ruins of the old roads
      layers.push(
        <g key="l1">
          <path d={ridgePath(rand, fx(54 + rand() * 14), 14 + rand() * 8)} fill={t.layers[0]} />
        </g>,
        <g key="l2">
          <path d={spirePath(rand, fx(86 + rand() * 14), 5 + Math.floor(rand() * 3), nearStyle)} fill={t.layers[1]} />
        </g>,
        <g key="l3">
          <path d={ridgePath(rand, 112, 10, 8 + Math.floor(rand() * 4))} fill={t.layers[2]} />
        </g>,
        ...motes(rand, t.mote, 5 + Math.floor(rand() * 6), 0.5, 1.3, 60).map((m, i) => <g key={`m${i}`}>{m}</g>),
      );
    }
  }

  // vignette
  layers.push(
    <rect key="v" x="0" y="0" width={W} height={H} fill="url(#art-vignette)" />,
  );
  return <>{layers}</>;
}

export function CardArtwork({ def, className }: { def: CardDef; className?: string }) {
  const domain = def.domain;
  const t = DOMAIN_THEMES[domain];
  const rand = artRand(seedFromId(def.id));
  const uid = `art-${def.id}`;
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`sky-${domain}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={t.skyTop} />
          <stop offset="58%" stopColor={t.skyMid} />
          <stop offset="100%" stopColor={t.skyLow} />
        </linearGradient>
        <radialGradient id="art-vignette" cx="50%" cy="42%" r="75%">
          <stop offset="60%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.55)" />
        </radialGradient>
      </defs>
      {domainScene(domain, rand)}
      {/* commissioned illustration, when present in public/art; otherwise the procedural plate above shows */}
      {hasArt(def.id) ? (
        <image
        href={artUrl(def.id)}
        width={W}
        height={H}
        preserveAspectRatio="xMidYMid slice"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      ) : null}
      {/* type emblem watermark, bottom right */}
      <g opacity="0.34" transform={`translate(${W - 30} ${H - 26}) scale(0.85)`}>
        <path d={TYPE_ICON[def.type as CardType]} fill="rgba(0,0,0,0.55)" />
        <path d={TYPE_ICON[def.type as CardType]} fill="none" stroke={t.soft} strokeWidth="0.7" />
      </g>
      <title>{uid}</title>
    </svg>
  );
}

/** Atmospheric domain banner (no type emblem) for home screen / headers. */
export function DomainArt({
  domain,
  seedKey,
  className,
}: {
  domain: DomainId;
  seedKey: string;
  className?: string;
}) {
  const rand = artRand(seedFromId(seedKey));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`sky-${domain}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={DOMAIN_THEMES[domain].skyTop} />
          <stop offset="58%" stopColor={DOMAIN_THEMES[domain].skyMid} />
          <stop offset="100%" stopColor={DOMAIN_THEMES[domain].skyLow} />
        </linearGradient>
        <radialGradient id="art-vignette" cx="50%" cy="42%" r="75%">
          <stop offset="60%" stopColor="rgba(0,0,0,0)" />
          <stop offset="100%" stopColor="rgba(0,0,0,0.55)" />
        </radialGradient>
      </defs>
      {domainScene(domain, rand)}
    </svg>
  );
}

/** Champion portrait — a larger variant keyed by champion id. */
export function ChampionPortrait({
  domain,
  seedKey,
  className,
}: {
  domain: DomainId;
  seedKey: string;
  className?: string;
}) {
  const t = DOMAIN_THEMES[domain];
  const rand = artRand(seedFromId(seedKey));
  const ox = fx(60 + rand() * 80);
  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`psky-${domain}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={t.skyTop} />
          <stop offset="62%" stopColor={t.skyMid} />
          <stop offset="100%" stopColor={t.skyLow} />
        </linearGradient>
        <radialGradient id={`phalo-${domain}`} cx="50%" cy="30%" r="60%">
          <stop offset="0%" stopColor={t.orb} stopOpacity="0.4" />
          <stop offset="100%" stopColor={t.orb} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="200" height="200" fill={`url(#psky-${domain})`} />
      <circle cx={ox} cy="58" r="70" fill={`url(#phalo-${domain})`} />
      <circle cx={ox} cy="58" r="24" fill={t.orb} opacity="0.85" />
      {domainScene(domain, rand)}
    </svg>
  );
}
