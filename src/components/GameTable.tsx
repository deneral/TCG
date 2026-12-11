'use client';

import { useEffect, useRef, useState } from 'react';
import type {
  CombatAssignment,
  GameAction,
  GameState,
  Perm,
  PlayerId,
  TargetSpec,
} from '@/lib/game/types';
import { createGame, applyAction, castTargetRequirement, counterTargetNeeded } from '@/lib/game/engine';
import { getCard, SOVEREIGN_MAP } from '@/lib/game/registry';
import { myCreatures } from '@/lib/game/core';
import { canAttack, canBlock, guardCreatures } from '@/lib/game/combat';
import { canPlayCardNow, abilityOptions, canPowerNow, validPermTargets } from '@/lib/game/legality';
import { profileAction, AI_LEVELS, type AiLevel } from '@/lib/ai/profiles';
import { mulberry } from '@/lib/util/rand';
import { expandDeck, type TestDeck } from '@/lib/game/decks';
import { CardView, DomainSigil, PermView } from './CardView';
import { MatchReport } from './MatchReport';

const HUMAN: PlayerId = 0;
const BOT: PlayerId = 1;

type Targeting =
  | {
      mode: 'cast';
      cardUid: number;
      cardName: string;
      spec: TargetSpec;
      counter?: 'miracle' | 'any' | null;
    }
  | {
      mode: 'ability';
      sourceUid: number;
      index: number;
      cardName: string;
      abilityName: string;
      spec: TargetSpec;
    };

interface Props {
  deck: TestDeck;
  oppDeck: TestDeck;
  onExit: () => void;
}

export function GameTable({ deck, oppDeck, onExit }: Props) {
  const [s, setS] = useState<GameState | null>(null);
  const [targeting, setTargeting] = useState<Targeting | null>(null);
  const [selAttackers, setSelAttackers] = useState<CombatAssignment[]>([]);
  const [selBlocker, setSelBlocker] = useState<number | null>(null);
  const [blockAssign, setBlockAssign] = useState<{ blockerUid: number; attackerUid: number }[]>([]);
  const [discardSel, setDiscardSel] = useState<number[]>([]);
  const [showLog, setShowLog] = useState(false);
  const [autoPass, setAutoPass] = useState(true);
  const [botDelay, setBotDelay] = useState(true);
  const [aiLevel, setAiLevel] = useState<AiLevel>(3);
  const logRef = useRef<HTMLDivElement>(null);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const seedRef = useRef<number>(seed);
  const aiRand = useRef(mulberry(seed * 7 + 1));

  // create the game once
  useEffect(() => {
    const game = createGame({
      deckA: expandDeck(deck),
      deckB: expandDeck(oppDeck),
      sovereignA: deck.sovereign,
      sovereignB: oppDeck.sovereign,
      seed: seedRef.current,
      humanPlayer: HUMAN,
      vsAi: true,
    });
    setS(game);
  }, [deck, oppDeck]);

  // bot driver + human auto-pass
  useEffect(() => {
    if (!s || s.winner !== null) return;
    const p = s.pending;
    if (!p) return;
    if (p.player === BOT) {
      const timer = setTimeout(
        () =>
          setS((prev) => {
            if (!prev || prev.winner !== null) return prev;
            if (!prev.pending || prev.pending.player !== BOT) return prev;
            return applyAction(prev, profileAction(prev, aiLevel, aiRand.current));
          }),
        botDelay ? 420 : 40,
      );
      return () => clearTimeout(timer);
    }
    if (p.kind === 'priority' && p.player === HUMAN && autoPass) {
      const noResponse = !hasAnyResponse(s, HUMAN);
      const stackOnlyMine = s.stack.length > 0 && s.stack.every((item) => item.controller === HUMAN);
      const oppDeclined = s.players[BOT].passed;
      const defendWindow = s.active !== HUMAN; // opponent's turn: pass empty windows
      const ownResolve =
        s.active === HUMAN && s.stack.length > 0 && (stackOnlyMine || oppDeclined);
      if (noResponse && (defendWindow || ownResolve)) {
        const timer = setTimeout(
          () =>
            setS((prev) => {
              if (!prev || prev.winner !== null || !prev.pending) return prev;
              if (prev.pending.player !== HUMAN || prev.pending.kind !== 'priority') return prev;
              if (hasAnyResponse(prev, HUMAN)) return prev;
              const onlyMine =
                prev.stack.length > 0 && prev.stack.every((item) => item.controller === HUMAN);
              const declined = prev.players[BOT].passed;
              const ok =
                prev.active !== HUMAN ||
                (prev.stack.length > 0 && (onlyMine || declined));
              if (!ok) return prev;
              return applyAction(prev, { t: 'pass' });
            }),
          160,
        );
        return () => clearTimeout(timer);
      }
    }
  }, [s, autoPass, botDelay, aiLevel]);

  // auto-scroll the log
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [s?.log.length, showLog]);

  const dispatch = (action: GameAction) => {
    setS((prev) => (prev ? applyAction(prev, action) : prev));
  };

  if (!s) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="display text-xl gold">Summoning the Sovereign…</div>
      </div>
    );
  }

  const me = s.players[HUMAN];
  const isMyTurn = s.active === HUMAN;
  const pending = s.pending;

  // ---------- legality ----------
  const handPlays = me.hand.map((c) => ({ inst: c, opt: canPlayCardNow(s, HUMAN, c.uid) }));
  const abilities = abilityOptions(s, HUMAN);
  const power = canPowerNow(s, HUMAN);

  // ---------- fast-forward ----------
  const fastForward = () => {
    let cur = s;
    let g = 0;
    while (cur.winner === null && g++ < 80) {
      const p = cur.pending;
      if (!p) break;
      if (cur.stack.length > 0) break; // someone may respond
      if (p.kind === 'attackers') {
        if (p.player !== HUMAN) break;
        cur = applyAction(cur, { t: 'attackers', attacks: selAttackers });
        setSelAttackers([]);
        break;
      }
      if (p.kind === 'blockers') break;
      if (p.kind === 'discard-dusk') break;
      if (p.kind !== 'priority') break;
      if (p.player === HUMAN) {
        // pass my own empty window (only when I have nothing castable or it is my choice)
        cur = applyAction(cur, { t: 'pass' });
      } else {
        cur = applyAction(cur, profileAction(cur, aiLevel, aiRand.current));
      }
      if (cur.pending?.kind === 'blockers' || cur.pending?.kind === 'discard-dusk') break;
      if (cur.stack.length > 0) break;
    }
    setS(cur);
  };

  // ---------- cast interaction ----------
  const startCast = (cardUid: number) => {
    const play = handPlays.find((h) => h.inst.uid === cardUid);
    if (!play || !play.opt.playable) return;
    const def = getCard(play.inst.cardId);
    const spec = castTargetRequirement(def);
    const counter = counterTargetNeeded(def);
    if (spec || counter) {
      setTargeting({
        mode: 'cast',
        cardUid,
        cardName: def.name,
        spec: spec ?? { kind: 'chosen-creature' },
        counter,
      });
    } else {
      dispatch({ t: 'playCard', cardUid, targetUids: [] });
    }
  };

  const abilityTargets = (sourceUid: number, index: number) => {
    const a = abilities.find((x) => x.sourceUid === sourceUid && x.index === index);
    if (!a || !a.playable) return;
    const perm = s.battlefield.find((p) => p.uid === sourceUid)!;
    const def = getCard(perm.cardId);
    const ab = def.activated![index];
    if (ab.target) {
      setTargeting({
        mode: 'ability',
        sourceUid,
        index,
        cardName: def.name,
        abilityName: ab.name,
        spec: ab.target,
      });
    } else {
      dispatch({ t: 'activate', sourceUid, index, targetUids: [] });
    }
  };

  // plain computation (hooks must not follow the early return above)
  const validTargets: number[] = (() => {
    if (!targeting || !s) return [];
    if (targeting.mode === 'cast' && targeting.counter) {
      return s.stack.filter((st) => st.kind === 'spell').map((st) => st.uid);
    }
    return validPermTargets(s, HUMAN, targeting.spec);
  })();

  const sovereignTargettable =
    !!targeting && targeting.mode === 'cast' && targeting.spec.kind === 'chosen-creature-or-sovereign';

  const clickPerm = (perm: Perm) => {
    // targeting flow first
    if (targeting && validTargets.includes(perm.uid)) {
      if (targeting.mode === 'cast') {
        dispatch({ t: 'playCard', cardUid: targeting.cardUid, targetUids: [perm.uid] });
      } else {
        dispatch({
          t: 'activate',
          sourceUid: targeting.sourceUid,
          index: targeting.index,
          targetUids: [perm.uid],
        });
      }
      setTargeting(null);
      return;
    }
    // attack selection
    if (pending?.kind === 'attackers' && pending.player === HUMAN && perm.controller === HUMAN) {
      if (!canAttack(s, perm)) return;
      setSelAttackers((prev) => {
        const exists = prev.find((a) => a.uid === perm.uid);
        if (exists) return prev.filter((a) => a.uid !== perm.uid);
        const guards = guardCreatures(s, BOT);
        const uncovered = guards.filter(
          (g) => !prev.some((a) => a.target === g.uid) && g.uid !== perm.uid,
        );
        if (uncovered.length > 0) {
          // forced: attack an uncovered Guard creature first
          return [...prev, { uid: perm.uid, target: uncovered[0].uid }];
        }
        return [...prev, { uid: perm.uid, target: 'sovereign' }];
      });
      return;
    }
    // blocker selection
    if (pending?.kind === 'blockers' && pending.player === HUMAN && perm.controller === HUMAN) {
      if (blockAssign.some((b) => b.blockerUid === perm.uid)) {
        setBlockAssign((prev) => prev.filter((b) => b.blockerUid !== perm.uid));
        return;
      }
      setSelBlocker(perm.uid === selBlocker ? null : perm.uid);
      return;
    }
    if (targeting && selBlocker === null && perm.controller === HUMAN) {
      // assign a selected blocker to this attacker (block flow)
    }
    if (selBlocker !== null && perm.controller === BOT) {
      const attackerUids = (s.combat?.attackers ?? []).map((a) => a.uid);
      if (attackerUids.includes(perm.uid)) {
        const blocker = s.battlefield.find((p) => p.uid === selBlocker)!;
        if (canBlock(s, blocker, perm)) {
          setBlockAssign((prev) => [
            ...prev.filter((b) => b.blockerUid !== selBlocker),
            { blockerUid: selBlocker, attackerUid: perm.uid },
          ]);
          setSelBlocker(null);
        }
      }
    }
  };

  const clickStackItem = (uid: number) => {
    if (targeting && targeting.mode === 'cast' && targeting.counter && validTargets.includes(uid)) {
      dispatch({ t: 'playCard', cardUid: targeting.cardUid, targetUids: [uid] });
      setTargeting(null);
    }
  };

  const clickSovereign = (player: PlayerId) => {
    if (targeting?.mode === 'cast' && sovereignTargettable && player === BOT) {
      dispatch({ t: 'playCard', cardUid: targeting.cardUid, targetUids: [], targetPlayer: player });
      setTargeting(null);
    }
  };

  const confirmAttackers = () => {
    if (pending?.kind !== 'attackers') return;
    dispatch({ t: 'attackers', attacks: selAttackers });
    setSelAttackers([]);
  };

  const confirmBlockers = () => {
    if (pending?.kind !== 'blockers') return;
    dispatch({ t: 'blockers', blocks: blockAssign });
    setBlockAssign([]);
    setSelBlocker(null);
  };

  const confirmDiscard = () => {
    if (pending?.kind !== 'discard-dusk') return;
    dispatch({ t: 'discard-dusk', cardUids: discardSel });
    setDiscardSel([]);
  };

  const attackerUidSet = new Set((s.combat?.attackers ?? []).map((a) => a.uid));
  const blockerUidSet = new Set(Object.keys(s.combat?.blocks ?? {}).map(Number));

  const phaseLabel = () => {
    switch (s.phase) {
      case 'dawn':
        return 'Dawn';
      case 'creation':
        return 'Creation';
      case 'conflict':
        return `Conflict — ${s.step ?? ''}`;
      case 'dusk':
        return 'Dusk';
      case 'gameover':
        return 'Game over';
    }
  };

  const targetingPerm = (uid: number) => validTargets.includes(uid);

  const renderCreatures = (player: PlayerId) => {
    const list = myCreatures(s, player).sort((a, b) => a.uid - b.uid);
    const perms = s.battlefield
      .filter((p) => p.controller === player && p.type !== 'creature')
      .sort((a, b) => a.uid - b.uid);
    return (
      <div className="flex items-end gap-3 min-h-[190px]">
        {list.map((perm) => {
          const attacking = attackerUidSet.has(perm.uid);
          const blocking = blockerUidSet.has(perm.uid);
          const selAttack = selAttackers.some((a) => a.uid === perm.uid);
          const selBlock = selBlocker === perm.uid || blockAssign.some((b) => b.blockerUid === perm.uid);
          const label = selAttack
            ? selAttackers.find((a) => a.uid === perm.uid)!.target === 'sovereign'
              ? '→ Sovereign'
              : '→ Guard'
            : blocking
              ? 'blocking'
              : attacking
                ? 'ATTACK'
                : perm.sick
                  ? 'new'
                  : '';
          return (
            <PermView
              key={perm.uid}
              s={s}
              perm={perm}
              attacking={attacking || selAttack}
              blocking={blocking || selBlock}
              selected={selBlock}
              targetable={targetingPerm(perm.uid)}
              label={label}
              onClick={() => clickPerm(perm)}
            />
          );
        })}
        {perms.length > 0 ? (
          <div className="flex flex-col gap-1.5 ml-2">
            {perms.map((perm) => (
              <PermView
                key={perm.uid}
                s={s}
                perm={perm}
                targetable={targetingPerm(perm.uid)}
                onClick={() => clickPerm(perm)}
              />
            ))}
          </div>
        ) : null}
        {list.length === 0 && perms.length === 0 ? (
          <div className="text-xs italic" style={{ color: 'var(--ink-dim)' }}>
            — nothing here yet —
          </div>
        ) : null}
      </div>
    );
  };

  const renderSovereignPanel = (player: PlayerId) => {
    const p = s.players[player];
    const sov = SOVEREIGN_MAP[p.sovereignId]!;
    const mine = player === HUMAN;
    const sovTargetable = targeting?.mode === 'cast' && sovereignTargettable && player === BOT;
    return (
      <div
        className={['panel px-4 py-3 flex items-center gap-4', sovTargetable ? 'targetable' : ''].join(' ')}
        style={{ cursor: sovTargetable ? 'crosshair' : undefined }}
        onClick={() => clickSovereign(player)}
      >
        <div className="flex flex-col items-center gap-1">
          <DomainSigil domain={sov.domain} size={30} />
          <div className="display text-sm font-bold" style={{ color: mine ? 'var(--gold)' : 'var(--flame)' }}>
            {sov.name.split(',')[0]}
          </div>
          <div className="text-[10px]" style={{ color: 'var(--ink-dim)' }}>
            {mine ? `You · ${AI_LEVELS.find((l) => l.level === aiLevel)?.name ?? ''}` : `Astral Echo (AI Lv ${aiLevel})`} · {sov.title.split(' of ')[0]}
          </div>
        </div>
        <div className="flex-1 min-w-[130px]">
          <div className="chip chip-health mb-1.5">
            <span className="dot" />
            Health <b className="gold">{Math.max(0, p.health)}</b>/{27}
          </div>
          <div className="hpbar">
            <div style={{ width: `${Math.max(0, Math.min(100, (p.health / 27) * 100))}%` }} />
          </div>
          <div className="mt-2 flex gap-2 flex-wrap text-[11px]">
            <span className="chip chip-essence">
              <span className="dot" />
              Essence {p.essence}/{p.maxEssence}
              {p.tempEssence > 0 ? <span className="gold"> (+{p.tempEssence} temp)</span> : null}
            </span>
            <span className="chip chip-echo">
              <span className="dot" />
              Echoes <b>{p.echoes}</b>/6
            </span>
            <span className="chip" style={{ opacity: 0.75 }}>
              hand {p.hand.length} · deck {p.deck.length} · disc {p.discard.length}
            </span>
          </div>
        </div>
        <div className="text-[10px] leading-snug w-[180px] hidden md:block" style={{ color: 'var(--ink-dim)' }}>
          <div className="gold mb-0.5">{sov.passive.name}:</div>
          {sov.passive.text}
          <div className="gold mt-1 mb-0.5">{sov.power.name} (◈{sov.power.echoCost}):</div>
          {sov.power.text}
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ maxWidth: 1180, margin: '0 auto' }}>
      {/* header */}
      <div className="flex items-center justify-between gap-3 px-3 py-2">
        <div className="display text-lg gold">Echoes of Eternity</div>
        <div className="flex items-center gap-3 text-xs">
          <span className="chip">
            Turn <b className="gold">{s.turn}</b>
          </span>
          <span className="chip">{isMyTurn ? 'Your turn' : "Opponent's turn"} · {phaseLabel()}</span>
          <select
            value={aiLevel}
            onChange={(e) => setAiLevel(Number(e.target.value) as AiLevel)}
            title="AI skill level (1 Beginner … 5 Expert)"
            style={{ background: 'rgba(0,0,0,.4)', border: '1px solid var(--gold-faint)', borderRadius: 6, padding: '4px 8px', color: 'var(--ink)' }}
          >
            {AI_LEVELS.map((l) => (
              <option key={l.level} value={l.level}>
                AI Lv {l.level} — {l.name}
              </option>
            ))}
          </select>
          <button className="btn btn-ghost" onClick={() => setShowLog((v) => !v)}>
            Log
          </button>
          <button className="btn btn-ghost" onClick={onExit}>
            Leave table
          </button>
        </div>
      </div>
      <div className="divider" />

      {/* opponent */}
      <div className="p-3 flex flex-col gap-3">
        {renderSovereignPanel(BOT)}
        <div className="panel-flat p-2 overflow-x-auto">{renderCreatures(BOT)}</div>
      </div>

      {/* center strip: stack + combat */}
      <div className="px-3">
        <div className="panel px-3 py-2 flex items-center gap-3 min-h-[54px]">
          <div className="text-[10px] uppercase tracking-widest shrink-0" style={{ color: 'var(--ink-dim)' }}>
            Stack
          </div>
          {s.stack.length === 0 ? (
            <div className="text-xs italic" style={{ color: 'var(--ink-dim)' }}>
              {s.combat && attackerUidSet.size > 0
                ? `${attackerUidSet.size} attacker(s) declared`
                : 'empty'}
            </div>
          ) : (
            <div className="flex flex-col gap-1 flex-1">
              {[...s.stack].reverse().map((item, i) => {
                const clickable =
                  targeting !== null && targeting.mode === 'cast' && !!targeting.counter && validTargets.includes(item.uid);
                return (
                  <div
                    key={item.uid}
                    className={['stack-item', clickable ? 'playable' : ''].join(' ')}
                    style={{ cursor: clickable ? 'crosshair' : undefined }}
                    onClick={() => clickStackItem(item.uid)}
                  >
                    <span className="gold display">{i === 0 ? '▶' : '↑'}</span>
                    <b>{item.name}</b>
                    <span className="text-[10px]" style={{ color: 'var(--ink-dim)' }}>
                      {item.controller === HUMAN ? 'you' : 'opponent'} · resolves {i + 1}
                      {i === 0 ? 'st' : i === 1 ? 'nd' : i === 2 ? 'rd' : 'th'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {s.combat && blockerUidSet.size > 0 ? (
            <div className="text-[11px] shrink-0" style={{ color: 'var(--echo)' }}>
              {blockerUidSet.size} blocker(s) assigned
            </div>
          ) : null}
        </div>
      </div>

      {/* my battlefield */}
      <div className="p-3 flex flex-col gap-3">
        <div className="panel-flat p-2 overflow-x-auto">{renderCreatures(HUMAN)}</div>
        {renderSovereignPanel(HUMAN)}
      </div>
      <div className="divider" />

      {/* hand + action bar */}
      <div className="p-3 pb-4 flex flex-col gap-3">
        <div className="panel p-1.5">
          <div className="hand">
            {me.hand.map((c) => {
              const play = handPlays.find((h) => h.inst.uid === c.uid)!;
              const def = getCard(c.cardId);
              return (
                <CardView
                  key={c.uid}
                  def={def}
                  playable={play.opt.playable && pending?.kind === 'priority' && pending.player === HUMAN}
                  onClick={() => startCast(c.uid)}
                  dimmed={!play.opt.playable}
                />
              );
            })}
            {me.hand.length === 0 ? (
              <div className="text-xs italic p-4" style={{ color: 'var(--ink-dim)' }}>
                — empty hand —
              </div>
            ) : null}
          </div>
        </div>

        {/* action bar */}
        <div className="flex flex-wrap items-center gap-2">
          {pending?.kind === 'attackers' && pending.player === HUMAN ? (
            <>
              <span className="text-xs gold">Declare attackers — click your ready creatures</span>
              {guardCreatures(s, BOT).length > 0 ? (
                <span className="text-[11px]" style={{ color: 'var(--flame)' }}>
                  Guard present: attacks must target Guard creatures first
                </span>
              ) : null}
              <button className="btn btn-primary" onClick={confirmAttackers}>
                Attack with {selAttackers.length}
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  dispatch({ t: 'attackers', attacks: [] });
                  setSelAttackers([]);
                }}
              >
                Skip attacks
              </button>
            </>
          ) : pending?.kind === 'blockers' && pending.player === HUMAN ? (
            <>
              <span className="text-xs gold">
                Declare blockers — click a creature, then click the attacker it blocks
              </span>
              <button className="btn btn-primary" onClick={confirmBlockers} disabled={blockAssign.length === 0}>
                Confirm {blockAssign.length} block{blockAssign.length === 1 ? '' : 's'}
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  dispatch({ t: 'blockers', blocks: [] });
                  setBlockAssign([]);
                }}
              >
                Take the hit
              </button>
              {blockAssign.map((b, i) => {
                const bp = s.battlefield.find((p) => p.uid === b.blockerUid)!;
                const ap = s.battlefield.find((p) => p.uid === b.attackerUid)!;
                return (
                  <span key={i} className="chip" style={{ fontSize: 11 }}>
                    {getCard(bp.cardId).name} → {getCard(ap.cardId).name}
                  </span>
                );
              })}
            </>
          ) : pending?.kind === 'discard-dusk' && pending.player === HUMAN ? null : (
            <>
              {pending?.player === HUMAN && pending?.kind === 'priority' ? (
                <>
                  <span className="text-xs" style={{ color: 'var(--ink-dim)' }}>
                    {isMyTurn ? 'Your Creation — play cards, abilities and Ascendant Powers' : s.pending?.prompt}
                  </span>
                  <button className="btn" onClick={() => dispatch({ t: 'pass' })}>
                    Pass
                  </button>
                  {isMyTurn && s.stack.length === 0 ? (
                    <button className="btn btn-primary" onClick={fastForward}>
                      End turn ▸
                    </button>
                  ) : null}
                  {!isMyTurn && s.stack.length > 0 ? (
                    <button className="btn btn-primary" onClick={() => dispatch({ t: 'pass' })}>
                      Let it resolve
                    </button>
                  ) : null}
                </>
              ) : null}
            </>
          )}

          <div className="flex-1" />
          {power.ok ? (
            <button className="btn btn-primary" onClick={() => dispatch({ t: 'power' })}>
              ◈ {SOVEREIGN_MAP[me.sovereignId]!.power.name} — Ascendant Power (4 Echoes)
            </button>
          ) : null}
          {abilities
            .filter((a) => a.playable)
            .map((a) => (
              <button key={`${a.sourceUid}-${a.index}`} className="btn" onClick={() => abilityTargets(a.sourceUid, a.index)}>
                {a.cardName}: {a.name} ({a.costEssence}E{a.costEcho ? `+${a.costEcho}◈` : ''})
              </button>
            ))}
          <label className="text-[10px] flex items-center gap-1" style={{ color: 'var(--ink-dim)' }}>
            <input type="checkbox" checked={autoPass} onChange={(e) => setAutoPass(e.target.checked)} /> auto-pass
          </label>
          <label className="text-[10px] flex items-center gap-1" style={{ color: 'var(--ink-dim)' }}>
            <input type="checkbox" checked={botDelay} onChange={(e) => setBotDelay(e.target.checked)} /> AI pace
          </label>
          <button className="btn btn-danger btn-ghost" onClick={() => dispatch({ t: 'concede', player: HUMAN })}>
            Concede
          </button>
        </div>
      </div>

      {/* targeting banner */}
      {targeting ? (
        <div
          className="fixed top-0 inset-x-0 z-40 py-2 px-4 flex items-center justify-center gap-4"
          style={{ background: 'rgba(10,7,4,0.92)', borderBottom: '1px solid var(--gold-faint)' }}
        >
          <span className="text-xs gold display">
            {targeting.mode === 'cast' ? `Cast ${targeting.cardName}` : `${targeting.cardName} — ${targeting.abilityName}`}
          </span>
          <span className="text-[11px]" style={{ color: 'var(--ink-dim)' }}>
            {targeting.mode === 'cast' && targeting.counter
              ? 'click a spell on the stack to counter'
              : targeting.spec.kind === 'chosen-creature-or-sovereign'
                ? 'click a creature or the enemy Sovereign'
                : 'click a highlighted target'}
          </span>
          <button className="btn btn-ghost" onClick={() => setTargeting(null)}>
            Cancel (Esc)
          </button>
        </div>
      ) : null}

      {/* dusk discard modal */}
      {pending?.kind === 'discard-dusk' && pending.player === HUMAN ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6" style={{ background: 'rgba(6,4,2,0.85)' }}>
          <div className="panel p-6 max-w-3xl">
            <div className="display text-lg gold mb-1">Dusk — hand limit</div>
            <div className="text-xs mb-4" style={{ color: 'var(--ink-dim)' }}>
              Discard {me.hand.length - 7} card{me.hand.length - 7 === 1 ? '' : 's'} (click to select)
            </div>
            <div className="hand">
              {me.hand.map((c) => {
                const def = getCard(c.cardId);
                const picked = discardSel.includes(c.uid);
                return (
                  <CardView
                    key={c.uid}
                    def={def}
                    playable
                    dimmed={picked}
                    onClick={() =>
                      setDiscardSel((prev) =>
                        prev.includes(c.uid) ? prev.filter((x) => x !== c.uid) : [...prev, c.uid],
                      )
                    }
                  />
                );
              })}
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                className="btn btn-primary"
                disabled={discardSel.length !== me.hand.length - 7}
                onClick={confirmDiscard}
              >
                Discard {discardSel.length}
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  const w = [...me.hand];
                  const picks: number[] = [];
                  for (let i = 0; i < me.hand.length - 7; i++) {
                    let worst = 0;
                    for (let j = 1; j < w.length; j++) {
                      if (getCard(w[j].cardId).essence > getCard(w[worst].cardId).essence) worst = j;
                    }
                    picks.push(w[worst].uid);
                    w.splice(worst, 1);
                  }
                  setDiscardSel(picks);
                }}
              >
                Auto (most expensive)
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* log drawer */}
      {showLog ? (
        <div
          className="fixed right-0 top-0 bottom-0 z-30 w-[340px] panel p-3 flex flex-col"
          style={{ borderRadius: 0 }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="display gold text-sm">Game log</span>
            <button className="btn btn-ghost" onClick={() => setShowLog(false)}>
              ✕
            </button>
          </div>
          <div ref={logRef} className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
            {s.log.map((l, i) => (
              <div key={i} className={`logline logline-${l.kind}`}>
                <span className="gold" style={{ fontSize: 10, marginRight: 4 }}>
                  {l.turn}
                </span>
                {l.text}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* match report */}
      {s.winner !== null ? (
        <MatchReport
          s={s}
          onRematch={() => {
            seedRef.current = Math.floor(Math.random() * 1_000_000);
            aiRand.current = mulberry(seedRef.current * 7 + 1);
            setS(
              createGame({
                deckA: expandDeck(deck),
                deckB: expandDeck(oppDeck),
                sovereignA: deck.sovereign,
                sovereignB: oppDeck.sovereign,
                seed: seedRef.current,
                humanPlayer: HUMAN,
                vsAi: true,
              }),
            );
          }}
          onExit={onExit}
        />
      ) : null}
    </div>
  );
}

function hasAnyResponse(s: GameState, player: PlayerId): boolean {
  if (s.stack.length > 0) {
    // any castable intervention (counters etc.)
    const hasCounter = s.players[player].hand.some((c) => {
      const opt = canPlayCardNow(s, player, c.uid);
      return opt.playable;
    });
    if (hasCounter) return true;
  }
  const ab = abilityOptions(s, player).some((a) => a.playable);
  if (ab) return true;
  return false;
}
