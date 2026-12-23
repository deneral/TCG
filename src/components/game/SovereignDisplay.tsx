'use client';

import type { GameState, PlayerId, PlayerState } from '@/lib/game/types';
import { SOVEREIGN_MAP } from '@/lib/game/registry';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import { SovereignPortrait } from '@/components/ui/CardArtwork';
import { DomainSigil } from '@/components/CardView';
import { useCardInteraction } from '@/components/ui/useCardInteraction';
import { CFG } from '@/lib/game/constants';

// ============================================================
// SovereignDisplay — the Sovereign as a major character element:
// portrait, name/title, domain insignia, health bar, Essence pips,
// Echo gems, passive + Ascendant Power, availability state.
// ============================================================

export function SovereignDisplay({
  s,
  player,
  aiLevelName,
  onInspect,
  onClick,
  onPower,
  powerAvailable,
  targetable,
  bannerRef,
}: {
  s: GameState;
  player: PlayerId;
  aiLevelName?: string;
  onInspect?: () => void;
  onClick?: () => void;
  onPower?: () => void;
  powerAvailable?: boolean;
  targetable?: boolean;
  bannerRef?: React.Ref<HTMLDivElement>;
}) {
  const p: PlayerState = s.players[player];
  const sov = SOVEREIGN_MAP[p.sovereignId]!;
  const theme = DOMAIN_THEMES[sov.domain];
  const health = Math.max(0, p.health);
  const powerReady =
    powerAvailable ??
    (!p.powerUsed && p.echoes >= CFG.powerEchoCost && s.phase === 'creation' && s.active === player);
  const interaction = useCardInteraction({ onTap: onClick, onLongPress: onInspect });

  const essencePips: React.ReactNode[] = [];
  for (let i = 0; i < CFG.maxEssence; i++) {
    const isTemp = p.tempEssence > 0 && i >= p.essence - p.tempEssence;
    essencePips.push(
      <span
        key={i}
        className={['pip', i < p.essence ? (isTemp ? 'temp' : 'lit') : ''].join(' ')}
        title={`Essence ${p.essence}/${p.maxEssence}${p.tempEssence ? ` (+${p.tempEssence} temp)` : ''}`}
      />,
    );
  }
  const echoGems: React.ReactNode[] = [];
  for (let i = 0; i < CFG.maxEchoes; i++) {
    echoGems.push(<span key={i} className={['gem', i < p.echoes ? 'lit' : ''].join(' ')} />);
  }

  return (
    <div
      ref={bannerRef}
      className={[
        'zone sov-banner',
        targetable ? 'sov-targetable' : '',
        p.powerUsed ? 'power-spent' : '',
      ].join(' ')}
      style={{
        borderColor: targetable ? 'var(--gold)' : `${theme.accent}55`,
        background: `linear-gradient(100deg, ${theme.deep}cc, rgba(20,16,12,0.9) 65%), radial-gradient(circle at 0% 50%, ${theme.glow}, transparent 55%)`,
      }}
      {...interaction}
    >
      <div className="sov-portrait" aria-hidden="true">
        <SovereignPortrait domain={sov.domain} seedKey={sov.id} />
      </div>
      <div className="sov-main">
        <div className="flex items-center gap-2 min-w-0">
          <DomainSigil domain={sov.domain} size={16} />
          <span className="display text-sm font-bold truncate" style={{ color: theme.soft }}>
            {sov.name.split(',')[0]}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] mt-0.5" style={{ color: 'var(--ink-dim)' }}>
          <span className="num" aria-label={`${health} of ${CFG.startingHealth} health`}>
            {health}/{CFG.startingHealth} ♥
          </span>
          {p.powerUsed ? <span>· power used</span> : null}
          {aiLevelName ? (
            <span className="text-[10px] px-1.5 rounded shrink-0" style={{ border: '1px solid rgba(168,158,131,0.25)' }}>
              {aiLevelName}
            </span>
          ) : null}
        </div>
        <div className="hpbar mt-1">
          <div style={{ width: `${Math.max(0, Math.min(100, (health / CFG.startingHealth) * 100))}%` }} />
        </div>
        <div className="flex items-center gap-3 mt-1 text-[11px] num">
          <span className="flex items-center gap-1" title="Essence">
            <span className="pip lit" style={{ width: 7, height: 7 }} />
            {p.essence}/{p.maxEssence}
            {p.tempEssence > 0 ? <span style={{ color: 'var(--echo)' }}>+{p.tempEssence}</span> : null}
          </span>
          <span className="flex items-center gap-1" title="Echoes">
            <span className="gem lit" style={{ width: 8, height: 8 }} />
            {p.echoes}/{CFG.maxEchoes}
          </span>
        </div>
      </div>
      <div className="sov-side">
        <div className="pip-row">{essencePips}</div>
        <div className="gem-row">{echoGems}</div>
        <div className="text-[10px] num" style={{ color: 'var(--ink-dim)' }}>
          hand {p.hand.length} · deck {p.deck.length} · disc {p.discard.length}
        </div>
      </div>
      <button
        className={[
          'sov-power-btn',
          powerReady ? 'sov-power-ready' : '',
          p.powerUsed ? 'sov-power-used' : '',
        ].join(' ')}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          if (powerReady && onPower) onPower();
          else onInspect?.();
        }}
        title={`${sov.power.name} (${sov.power.echoCost} Echoes) — ${sov.power.text}`}
        aria-label={`Ascendant Power: ${sov.power.name}, ${sov.power.echoCost} echoes`}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 2 L15 9 L22 12 L15 15 L12 22 L9 15 L2 12 L9 9 Z" fill="currentColor" />
        </svg>
        <span className="sov-power-name">{sov.power.name}</span>
        <span className="num">{sov.power.echoCost}◈</span>
      </button>
    </div>
  );
}
