'use client';

import type { CardDef, Keyword } from '@/lib/game/types';
import { KEYWORD_TEXT } from '@/lib/game/types';
import { TYPE_LABEL } from '@/lib/game/registry';
import { FRAME_TINTS, KEYWORD_GLYPH, RARITY_CLASS } from './tokens';
import { CardArtwork } from './CardArtwork';

// ============================================================
// CardFrame — the collectible card visual system.
// One frame anatomy for all six card types, driven by --cw so it
// scales across battlefield / hand / catalog / inspection sizes.
// ============================================================

export type CardSize = 'xs' | 'sm' | 'md' | 'lg';

const SIZE_WIDTH: Record<CardSize, number> = {
  xs: 104, // battlefield compact
  sm: 156, // hand
  md: 190, // catalog grid
  lg: 300, // inspection
};

export function KeywordPips({ kws }: { kws: Keyword[] }) {
  if (kws.length === 0) return null;
  return (
    <div className="tcg-kws">
      {kws.map((k, i) => (
        <span
          key={i}
          className="kw-pip"
          title={KEYWORD_TEXT[k.id].replace('X', String(k.x ?? 1))}
        >
          {KEYWORD_GLYPH[k.id]}
          {k.id === 'ward' ? ` ${k.x ?? 1}` : ''}
        </span>
      ))}
    </div>
  );
}

export function CardFrame({
  def,
  size = 'md',
  variant = 'full',
  // state modifiers
  playable,
  dimmed,
  selected,
  targetable,
  attacking,
  blocking,
  exhausted,
  sick,
  isToken,
  damage,
  counters,
  showFlavor = false,
  compactRules,
  children,
  footer,
  onPointerDown,
  onPointerUp,
  onPointerMove,
  onPointerLeave,
  onPointerCancel,
  onClick,
  style,
  cardRef,
  ariaLabel,
  role,
  tabIndex,
}: {
  def: CardDef;
  size?: CardSize;
  variant?: 'full' | 'battle';
  playable?: boolean;
  dimmed?: boolean;
  selected?: boolean;
  targetable?: boolean;
  attacking?: boolean;
  blocking?: boolean;
  exhausted?: boolean;
  sick?: boolean;
  isToken?: boolean;
  damage?: number;
  counters?: number;
  showFlavor?: boolean;
  compactRules?: boolean;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerUp?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerLeave?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerCancel?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  style?: React.CSSProperties;
  cardRef?: React.Ref<HTMLDivElement>;
  ariaLabel?: string;
  role?: string;
  tabIndex?: number;
}) {
  const tint = FRAME_TINTS[def.domain];
  const width = SIZE_WIDTH[size];
  const cw = `var(--cw-${size}, ${width}px)`;
  const isBattle = variant === 'battle';
  // Rules text is NEVER truncated — the text box always shows the full
  // wording; the font auto-fits long texts and the card grows to fit.
  const rules = def.text;
  const textLen = rules.length;
  const fontScale =
    isBattle
      ? textLen > 160 ? 0.72 : textLen > 90 ? 0.82 : 1
      : textLen > 200 ? 0.68 : textLen > 150 ? 0.76 : textLen > 100 ? 0.86 : textLen > 60 ? 0.93 : 1;
  void compactRules;

  return (
    <div
      ref={cardRef}
      className={[
        'tcg-card',
        isBattle ? 'tcg-card-battle' : '',
        playable ? 'playable' : '',
        dimmed ? 'dimmed' : '',
        selected ? 'selected' : '',
        targetable ? 'targetable' : '',
        attacking ? 'attacking' : '',
        blocking ? 'blocking' : '',
        exhausted ? 'exhausted' : '',
        sick ? 'sick-card' : '',
        isToken ? 'card-token' : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={{ ['--cw' as string]: cw, ['--frame-a' as string]: tint.a, ['--frame-b' as string]: tint.b, ...style }}
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      onPointerCancel={onPointerCancel}
      onClick={onClick}
      role={role}
      aria-label={ariaLabel}
      tabIndex={tabIndex}
    >
      <div className="tcg-card-inner">
        {/* header: name + costs */}
        <div className="tcg-head">
          <span
            className={['tcg-name', def.legendary ? 'legendary' : ''].join(' ')}
            title={def.name}
          >
            {def.legendary ? '✦ ' : ''}
            {def.name}
          </span>
          <span className="tcg-cost" title="Essence cost">
            {isToken ? 'T' : def.essence}
          </span>
        </div>

        {/* art window — dominates the battle variant */}
        <div className="tcg-art">
          <CardArtwork def={def} />
        </div>

        {/* type bar (full variant only) */}
        {!isBattle ? (
          <div className="tcg-typebar" title={`${TYPE_LABEL[def.type]}${def.subtypes.length ? ` — ${def.subtypes.join(' ')}` : ''}`}>
            <span>{TYPE_LABEL[def.type]}</span>
            {(() => {
              const shown = def.subtypes.filter((s) => s.toLowerCase() !== TYPE_LABEL[def.type].toLowerCase());
              return shown.length > 0 ? <span className="tcg-subtypes">— {shown.join(' ')}</span> : null;
            })()}
            {def.legendary ? <span style={{ marginLeft: 'auto' }}>✦</span> : null}
          </div>
        ) : null}

        {/* rules text — always fully visible (auto-fit font, no truncation) */}
        <div className="tcg-rules">
          <KeywordPips kws={def.keywords ?? []} />
          {isBattle ? (
            <div
              className="tcg-rules-battle-text"
              style={{
                fontSize: `calc(var(--cw) * ${0.036 * fontScale})`,
                lineHeight: 1.25,
                overflowWrap: 'break-word',
              }}
            >
              {rules || '\u00a0'}
            </div>
          ) : (
            <div
              style={{
                fontSize: `calc(var(--cw) * ${0.05 * fontScale})`,
                lineHeight: 1.3,
                overflowWrap: 'break-word',
                whiteSpace: 'pre-line',
              }}
            >
              {rules || '\u00a0'}
            </div>
          )}
          {showFlavor && def.flavor && !isBattle ? <div className="flavor">{def.flavor}</div> : null}
        </div>

        {/* stats */}
        {def.type === 'creature' ? (
          <div className="tcg-stats">
            <span className="tcg-stat tcg-atk">
              <svg width={size === 'xs' ? 9 : 11} height={size === 'xs' ? 9 : 11} viewBox="0 0 24 24" aria-hidden="true" style={{ opacity: 0.8 }}>
                <path d="M3 21 L14 10 M14 10 L19 3 L21 5 L14 10 M6 18 L4 20 M8 15 L5 12 M11 12 L13 14" stroke="#ffd9c2" strokeWidth="2.2" fill="none" strokeLinecap="round" />
              </svg>
              {def.atk}
            </span>
            <span className="tcg-stat tcg-hp">
              <svg width={size === 'xs' ? 9 : 11} height={size === 'xs' ? 9 : 11} viewBox="0 0 24 24" aria-hidden="true" style={{ opacity: 0.85 }}>
                <path d="M12 2 L20 5 L20 11 C20 17 16 21 12 22 C8 21 4 17 4 11 L4 5 Z" fill="#c9ecc9" opacity="0.18" />
                <path d="M12 2 L20 5 L20 11 C20 17 16 21 12 22 C8 21 4 17 4 11 L4 5 Z" stroke="#c9ecc9" strokeWidth="2" fill="none" />
              </svg>
              {def.hp}
            </span>
          </div>
        ) : (
          <div className="tcg-stats" style={{ minHeight: 'calc(var(--cw) * 0.045)' }}>
            <span style={{ fontSize: 'calc(var(--cw) * 0.04)', color: 'var(--ink-faint)', letterSpacing: '0.14em', textTransform: 'uppercase' }}>
            </span>
          </div>
        )}

        {/* overlays: damage + counters */}
        {damage && damage > 0 ? <div className="dmg-badge">−{damage}</div> : null}
        {counters && counters > 0 ? <div className="counter-badge">{counters}</div> : null}

        {children}
        {footer}
      </div>
      <span className={['tcg-rarity', RARITY_CLASS[def.rarity] ?? 'tcg-rarity-common'].join(' ')} />
    </div>
  );
}
