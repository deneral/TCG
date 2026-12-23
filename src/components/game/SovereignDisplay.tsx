'use client';

import type { GameState, PlayerId, PlayerState } from '@/lib/game/types';
import { getCard } from '@/lib/game/registry';
import { colorsOfCard, COLOR_META } from '@/lib/game/colors';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import { SovereignPortrait } from '@/components/ui/CardArtwork';
import { DomainSigil } from '@/components/CardView';
import { useCardInteraction } from '@/components/ui/useCardInteraction';
import { CFG } from '@/lib/game/constants';

// ============================================================
// SovereignDisplay — the Sovereign as a major character element:
// portrait, name, colors, health bar, Essence pips, sovereign
// ability state. Phase 5: the Sovereign is any creature card
// commanding from the Sovereign zone; there are no Echoes.
// ============================================================

export function SovereignDisplay({
  s,
  player,
  aiLevelName,
  onInspect,
  onClick,
  targetable,
  bannerRef,
}: {
  s: GameState;
  player: PlayerId;
  aiLevelName?: string;
  onInspect?: () => void;
  onClick?: () => void;
  targetable?: boolean;
  bannerRef?: React.Ref<HTMLDivElement>;
}) {
  const p: PlayerState = s.players[player];
  const def = getCard(p.sovereign.cardId);
  const theme = DOMAIN_THEMES[def.domain];
  const health = Math.max(0, p.health);
  const colors = colorsOfCard(def);
  const interaction = useCardInteraction({ onTap: onClick, onLongPress: onInspect });
  const exhausted = p.sovereign.exhausted;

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

  return (
    <div
      ref={bannerRef}
      className={['zone sov-banner', targetable ? 'sov-targetable' : '', exhausted ? 'power-spent' : ''].join(' ')}
      style={{
        borderColor: targetable ? 'var(--gold)' : `${theme.accent}55`,
        background: `linear-gradient(100deg, ${theme.deep}cc, rgba(20,16,12,0.9) 65%), radial-gradient(circle at 0% 50%, ${theme.glow}, transparent 55%)`,
      }}
      {...interaction}
    >
      <div className="sov-portrait" aria-hidden="true">
        <SovereignPortrait domain={def.domain} seedKey={`sov-${def.id}`} />
      </div>
      <div className="sov-main">
        <div className="flex items-center gap-2 min-w-0">
          <DomainSigil domain={def.domain} size={16} />
          <span className="display text-sm font-bold truncate" style={{ color: theme.soft }}>
            {def.name.split(',')[0]}
          </span>
          {colors.map((c) => (
            <span
              key={c}
              title={`${COLOR_META[c].name} color`}
              style={{
                display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                background: `linear-gradient(135deg, ${COLOR_META[c].soft}, ${COLOR_META[c].color})`,
                boxShadow: `0 0 4px ${COLOR_META[c].color}aa`,
              }}
            />
          ))}
        </div>
        <div className="flex items-center gap-2 text-[11px] mt-0.5" style={{ color: 'var(--ink-dim)' }}>
          <span className="num" aria-label={`${health} of ${CFG.startingHealth} health`}>
            {health}/{CFG.startingHealth} ♥
          </span>
          {exhausted ? <span>· commanded this turn</span> : null}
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
            {p.tempEssence > 0 ? <span style={{ color: 'var(--gold)' }}>+{p.tempEssence}</span> : null}
          </span>
        </div>
      </div>
      <div className="sov-side">
        <div className="pip-row">{essencePips}</div>
        <div className="text-[10px] num" style={{ color: 'var(--ink-dim)' }}>
          hand {p.hand.length} · deck {p.deck.length} · disc {p.discard.length}
        </div>
      </div>
    </div>
  );
}
