'use client';

import type { GameState, PlayerId, PlayerState } from '@/lib/game/types';
import { getCard } from '@/lib/game/registry';
import { colorsOfCard, COLOR_META } from '@/lib/game/colors';
import { DOMAIN_THEMES } from '@/components/ui/tokens';
import { ChampionPortrait } from '@/components/ui/CardArtwork';
import { CardView, DomainSigil } from '@/components/CardView';
import { useCardInteraction } from '@/components/ui/useCardInteraction';
import { CFG } from '@/lib/game/constants';

// ============================================================
// ChampionDisplay — the Champion as a major character element:
// the FULL champion card (with its rules text always visible),
// name, colors, health bar, Essence pips, champion ability state.
// The Champion is any creature card commanding from the Champion
// zone.
// ============================================================

export function ChampionDisplay({
  s,
  player,
  aiLevelName,
  onInspect,
  onClick,
  onOpenGrave,
  targetable,
  bannerRef,
  dropTargettable,
  onDrop,
}: {
  s: GameState;
  player: PlayerId;
  aiLevelName?: string;
  onInspect?: () => void;
  onClick?: () => void;
  /** open this player's Graveyard inspector (available any time, even mid-combat) */
  onOpenGrave?: (player: PlayerId) => void;
  targetable?: boolean;
  bannerRef?: React.Ref<HTMLDivElement>;
  /** drag & drop: this Champion accepts a dropped creature-or-Champion Intervention */
  dropTargettable?: boolean;
  onDrop?: (e: React.DragEvent<HTMLDivElement>) => void;
}) {
  const p: PlayerState = s.players[player];
  const def = getCard(p.champion.cardId);
  const theme = DOMAIN_THEMES[def.domain];
  const health = Math.max(0, p.health);
  const colors = colorsOfCard(def);
  const interaction = useCardInteraction({
    onTap: onClick,
    onLongPress: onInspect,
    // holding the plaque magnifies the Champion card itself
    peek: () => ({ def, championOf: player as 0 | 1 }),
  });
  const exhausted = p.champion.exhausted;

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
      className={['zone sov-banner', targetable ? 'sov-targetable' : '', dropTargettable ? 'drop-target' : '', exhausted ? 'power-spent' : ''].join(' ')}
      style={{
        borderColor: targetable ? 'var(--gold)' : `${theme.accent}55`,
        background: `linear-gradient(100deg, ${theme.deep}cc, rgba(20,16,12,0.9) 65%), radial-gradient(circle at 0% 50%, ${theme.glow}, transparent 55%)`,
      }}
      onDragOver={(e) => {
        if (!onDrop) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
      }}
      onDrop={(e) => onDrop?.(e)}
      {...interaction}
    >
      {/* the full Champion card — rules text always visible.
          On the compact phone-landscape layout CSS swaps this slot for
          the small round portrait (.sov-portrait) below. */}
      <div className="sov-card-slot" aria-label={`${def.name} — Champion card`}>
        <CardView def={def} size="xs" dimmed={exhausted} onInspect={onInspect} />
      </div>
      <ChampionPortrait domain={def.domain} seedKey={def.id} className="sov-portrait" />
      <div className="sov-main">
        <div className="sov-name-row flex items-center gap-2 min-w-0">
          <DomainSigil domain={def.domain} size={16} className="sov-name-sigil" />
          <span className="display text-sm font-bold truncate" style={{ color: theme.soft }}>
            {def.name.split(',')[0]}
          </span>
          {colors.map((c) => (
            <span
              key={c}
              className="sov-color-dot"
              title={`${COLOR_META[c].name} color`}
              style={{
                display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
                background: `linear-gradient(135deg, ${COLOR_META[c].soft}, ${COLOR_META[c].color})`,
                boxShadow: `0 0 4px ${COLOR_META[c].color}aa`,
              }}
            />
          ))}
        </div>
        <div className="sov-hp-row flex items-center gap-2 text-[11px] mt-0.5" style={{ color: 'var(--ink-dim)' }}>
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
        <div className="sov-ess-row flex items-center gap-3 mt-1 text-[11px] num">
          <span className="flex items-center gap-1" title="Essence">
            <span className="pip lit" style={{ width: 7, height: 7 }} />
            {p.essence}/{p.maxEssence}
            {p.tempEssence > 0 ? <span style={{ color: 'var(--gold)' }}>+{p.tempEssence}</span> : null}
          </span>
        </div>
        {/* zone strip — always visible, including the compact phone-landscape
            plaque: every player's hand / deck / Graveyard counts are known at
            any time, and the Graveyard opens its inspector */}
        <div className="sov-zone-row flex items-center gap-1.5 mt-1 text-[10px] num">
          <span title="cards in hand">hand {p.hand.length}</span>
          <span className="zone-deck" title="cards left in the deck">deck {p.deck.length}</span>
          <button
            type="button"
            className="zone-chip zone-chip-grave"
            title={`${p.graveyard.length} cards in ${def.name.split(',')[0]}'s Graveyard — tap to inspect`}
            aria-label={`Inspect ${def.name}'s Graveyard (${p.graveyard.length} cards)`}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onOpenGrave?.(player);
            }}
          >
            grave {p.graveyard.length}
          </button>
        </div>
      </div>
      <div className="sov-side">
        <div className="pip-row">{essencePips}</div>
      </div>
    </div>
  );
}
