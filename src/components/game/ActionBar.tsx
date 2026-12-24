'use client';

import type { GameState, Perm, PlayerId } from '@/lib/game/types';
import { getCard } from '@/lib/game/registry';
import type { AbilityPlayOption } from '@/lib/game/legality';

// ============================================================
// ActionBar — contextual action interface. Only relevant actions
// are displayed: Pass / Resolve / Confirm attackers / Confirm
// blockers / End turn / Champion and permanent abilities.
// ============================================================

export function ActionBar({
  s,
  me: humanId,
  selAttackers,
  blockAssign,
  onPass,
  onEndTurn,
  onConfirmAttackers,
  onSkipAttackers,
  onConfirmBlockers,
  onTakeHit,
  onAbility,
  abilities,
}: {
  s: GameState;
  me: PlayerId;
  selAttackers: { uid: number }[];
  blockAssign: { blockerUid: number; attackerUid: number }[];
  onPass: () => void;
  onEndTurn: () => void;
  onConfirmAttackers: () => void;
  onSkipAttackers: () => void;
  onConfirmBlockers: () => void;
  onTakeHit: () => void;
  onAbility: (sourceUid: number, index: number) => void;
  abilities: AbilityPlayOption[];
}) {
  const pending = s.pending;

  // 1. attacker declaration
  if (pending?.kind === 'attackers' && pending.player === humanId) {
    return (
      <ActionCluster>
        <span className="action-hint">
          Declare attackers — tap your ready creatures
        </span>
        <button className="btn btn-primary" onClick={onConfirmAttackers}>
          ⚔ Attack with {selAttackers.length}
        </button>
        <button className="btn btn-ghost" onClick={onSkipAttackers}>
          Skip attacks
        </button>
      </ActionCluster>
    );
  }

  // 2. blocker declaration
  if (pending?.kind === 'blockers' && pending.player === humanId) {
    return (
      <ActionCluster>
        <span className="action-hint">Tap a blocker, then tap the attacker it blocks</span>
        {blockAssign.length > 0 ? (
          <span className="flex flex-wrap gap-1.5 max-w-[46%]">
            {blockAssign.map((b, i) => {
              const bp = s.battlefield.find((p) => p.uid === b.blockerUid) as Perm | undefined;
              const ap = s.battlefield.find((p) => p.uid === b.attackerUid) as Perm | undefined;
              if (!bp || !ap) return null;
              return (
                <span key={i} className="chip" style={{ fontSize: 11 }}>
                  {getCard(bp.cardId).name} <span style={{ color: 'var(--gold)' }}>→</span> {getCard(ap.cardId).name}
                </span>
              );
            })}
          </span>
        ) : null}
        <button className="btn btn-primary" onClick={onConfirmBlockers} disabled={blockAssign.length === 0}>
          🛡 Confirm {blockAssign.length} block{blockAssign.length === 1 ? '' : 's'}
        </button>
        <button className="btn btn-ghost" onClick={onTakeHit}>
          Take the hit
        </button>
      </ActionCluster>
    );
  }

  // 3. discard-dusk: handled by modal
  if (pending?.kind === 'discard-dusk' && pending.player === humanId) {
    return (
      <ActionCluster>
        <span className="action-hint">Dusk — choose cards to discard (hand limit)</span>
      </ActionCluster>
    );
  }

  // 4. priority window
  if (pending?.kind === 'priority' && pending.player === humanId) {
    const myTurn = s.active === humanId;
    const stackEmpty = s.stack.length === 0;
    const oppStack = s.stack.some((it) => it.controller !== humanId);
    return (
      <ActionCluster>
        {myTurn && stackEmpty ? (
          <button className="btn btn-primary" onClick={onEndTurn} title="Pass priority through Battle and end the turn">
            End turn ▸
          </button>
        ) : null}
        {oppStack ? (
          <button className="btn btn-primary" onClick={onPass} title="Decline to respond; let the top of the stack resolve">
            Let it resolve
          </button>
        ) : null}
        <button className="btn" onClick={onPass}>
          Pass
        </button>
        {abilities
          .filter((a) => a.playable)
          .map((a) => (
            <button
              key={`${a.sourceUid}-${a.index}`}
              className={['btn', a.fromChampion ? 'btn-power' : ''].join(' ')}
              onClick={() => onAbility(a.sourceUid, a.index)}
              title={a.fromChampion ? 'Champion ability — usable from the Champion zone' : undefined}
            >
              {a.fromChampion ? '★ ' : ''}
              {a.cardName}: {a.name} ({a.costEssence}◆)
            </button>
          ))}
        {!myTurn ? (
          <span className="action-hint">{pending.prompt}</span>
        ) : null}
        <span className="action-hint italic act-tip" style={{ fontSize: 11 }}>
          tip: drag an Intervention from your hand onto a target to cast it
        </span>
      </ActionCluster>
    );
  }

  // 5. idle / opponent acting
  return (
    <ActionCluster>
      {s.active === humanId ? (
        <span className="action-hint" style={{ fontStyle: 'italic' }}>
          Your turn — the field awaits your command
        </span>
      ) : (
        <>
          <span className="chip shrink-0" style={{ color: 'var(--flame)', borderColor: 'rgba(226,84,62,0.4)' }}>
            <span className="dot" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--flame)', boxShadow: '0 0 6px var(--flame)', animation: 'sov-power-breathe 1.2s ease-in-out infinite' }} />
            Opponent is acting…
          </span>
          {s.pending?.prompt ? (
            <span className="action-hint truncate">{s.pending.prompt}</span>
          ) : null}
          <span className="action-hint italic act-tip flex-1 text-right" style={{ fontSize: 11 }}>
            long-press any card to inspect it
          </span>
        </>
      )}
    </ActionCluster>
  );
}

function ActionCluster({ children }: { children: React.ReactNode }) {
  return (
    <div className="action-cluster flex items-center gap-2.5 flex-wrap min-h-[48px] py-1">
      {children}
    </div>
  );
}
