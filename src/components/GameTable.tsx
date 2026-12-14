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
import { myCreatures, other } from '@/lib/game/core';
import { canAttack, canBlock, guardCreatures } from '@/lib/game/combat';
import { canPlayCardNow, abilityOptions, canPowerNow, validPermTargets } from '@/lib/game/legality';
import { profileAction, AI_LEVELS, type AiLevel } from '@/lib/ai/profiles';
import { mulberry } from '@/lib/util/rand';
import { expandDeck, type TestDeck } from '@/lib/game/decks';
import { CardView, DomainSigil, PermView, CardZoom, type ZoomTarget } from './CardView';
import { MatchReport } from './MatchReport';
import { CFG } from '@/lib/game/constants';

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

// ------------------------------------------------------------
// Attacker / blocker arrows
// ------------------------------------------------------------

interface Arrow {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  kind: 'attack' | 'block' | 'select-attack' | 'select-block';
}

const COMBAT_STEP_LABEL: Record<string, string> = {
  'before-combat': 'beginning',
  'declare-attackers': 'declare attackers',
  'attackers-response': 'attackers declared',
  'declare-blockers': 'declare blockers',
  'blockers-response': 'blockers declared',
  'pre-normal-damage': 'before damage',
  'normal-damage': 'damage',
  'post-combat': 'after damage',
};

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
  const [zoom, setZoom] = useState<ZoomTarget | null>(null);
  const [arrows, setArrows] = useState<Arrow[]>([]);
  const logRef = useRef<HTMLDivElement>(null);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const seedRef = useRef<number>(seed);
  const aiRand = useRef(mulberry(seed * 7 + 1));
  const permEls = useRef<Map<number, HTMLDivElement>>(new Map());
  const sovEls = useRef<Map<PlayerId, HTMLDivElement>>(new Map());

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
    // auto-pass: only when the human truly has nothing castable or activatable
    if (p.kind === 'priority' && p.player === HUMAN && autoPass && !hasAnyResponse(s, HUMAN)) {
      const timer = setTimeout(
        () =>
          setS((prev) => {
            if (!prev || prev.winner !== null || !prev.pending) return prev;
            if (prev.pending.player !== HUMAN || prev.pending.kind !== 'priority') return prev;
            if (hasAnyResponse(prev, HUMAN)) return prev;
            return applyAction(prev, { t: 'pass' });
          }),
        150,
      );
      return () => clearTimeout(timer);
    }
  }, [s, autoPass, botDelay, aiLevel]);

  // auto-scroll the log
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [s?.log.length, showLog]);

  // attacker/blocker arrows: measure element positions after every change
  useEffect(() => {
    if (!s) return;
    const compute = () => {
      const out: Arrow[] = [];
      const defender = other(s.active);
      const push = (fromEl: HTMLDivElement | undefined, toEl: HTMLDivElement | undefined, kind: Arrow['kind']) => {
        if (!fromEl || !toEl) return;
        const a = fromEl.getBoundingClientRect();
        const b = toEl.getBoundingClientRect();
        out.push({
          x1: a.left + a.width / 2,
          y1: a.top + a.height / 2,
          x2: b.left + b.width / 2,
          y2: b.top + b.height / 2,
          kind,
        });
      };
      // declared combat
      for (const atk of s.combat?.attackers ?? []) {
        push(
          permEls.current.get(atk.uid),
          atk.target === 'sovereign' ? sovEls.current.get(defender) : permEls.current.get(atk.target),
          'attack',
        );
      }
      for (const [bUid, aUid] of Object.entries(s.combat?.blocks ?? {})) {
        push(permEls.current.get(Number(bUid)), permEls.current.get(Number(aUid)), 'block');
      }
      // previews of the current selection
      if (s.pending?.kind === 'attackers') {
        for (const atk of selAttackers) {
          push(
            permEls.current.get(atk.uid),
            atk.target === 'sovereign' ? sovEls.current.get(defender) : permEls.current.get(atk.target),
            'select-attack',
          );
        }
      }
      if (s.pending?.kind === 'blockers') {
        for (const b of blockAssign) {
          push(permEls.current.get(b.blockerUid), permEls.current.get(b.attackerUid), 'select-block');
        }
      }
      setArrows(out);
    };
    compute();
    const raf = () => requestAnimationFrame(compute);
    window.addEventListener('resize', raf);
    window.addEventListener('scroll', raf, true);
    return () => {
      window.removeEventListener('resize', raf);
      window.removeEventListener('scroll', raf, true);
    };
  }, [s, selAttackers, blockAssign, zoom]);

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
      if (p.kind === 'discard-dawn') break;
      if (p.kind !== 'priority') break;
      if (p.player === HUMAN) {
        cur = applyAction(cur, { t: 'pass' });
      } else {
        cur = applyAction(cur, profileAction(cur, aiLevel, aiRand.current));
      }
      if (cur.pending?.kind === 'blockers' || cur.pending?.kind === 'discard-dawn') break;
      if (cur.stack.length > 0) break;
    }
    setS(cur);
  };

  // ---------- cast interaction ----------
  const startCast = (cardUid: number) => {
    const play = handPlays.find((h) => h.inst.uid === cardUid);
    if (!play) return;
    const def = getCard(play.inst.cardId);
    if (!play.opt.playable || pending?.kind !== 'priority' || pending.player !== HUMAN) {
      // not castable right now → show the magnified preview instead
      setZoom({ kind: 'card', def });
      return;
    }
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
    if (pending?.kind === 'blockers' && pending.player === HUMAN) {
      if (perm.controller === HUMAN) {
        if (blockAssign.some((b) => b.blockerUid === perm.uid)) {
          setBlockAssign((prev) => prev.filter((b) => b.blockerUid !== perm.uid));
          return;
        }
        setSelBlocker(perm.uid === selBlocker ? null : perm.uid);
        return;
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
        return;
      }
    }
    // nothing else to do → magnified preview
    setZoom({ kind: 'card', def: getCard(perm.cardId), perm, s });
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
      return;
    }
    setZoom({ kind: 'sovereign', player, s });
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
    if (pending?.kind !== 'discard-dawn') return;
    dispatch({ t: 'discard-dawn', cardUids: discardSel });
    setDiscardSel([]);
  };

  const attackerUidSet = new Set((s.combat?.attackers ?? []).map((a) => a.uid));
  const blockerUidSet = new Set(Object.keys(s.combat?.blocks ?? {}).map(Number));

  const targetingPerm = (uid: number) => validTargets.includes(uid);

  const registerPerm = (uid: number) => (el: HTMLDivElement | null) => {
    if (el) permEls.current.set(uid, el);
    else permEls.current.delete(uid);
  };

  const renderCreatures = (player: PlayerId) => {
    const list = myCreatures(s, player).sort((a, b) => a.uid - b.uid);
    const perms = s.battlefield
      .filter((p) => p.controller === player && p.type !== 'creature')
      .sort((a, b) => a.uid - b.uid);
    return (
      <div className="flex items-end gap-2 gt-board">
        {list.map((perm) => {
          const attacking = attackerUidSet.has(perm.uid);
          const blocking = blockerUidSet.has(perm.uid);
          const selAttack = selAttackers.some((a) => a.uid === perm.uid);
          const selBlock = selBlocker === perm.uid || blockAssign.some((b) => b.blockerUid === perm.uid);
          return (
            <PermView
              key={perm.uid}
              s={s}
              perm={perm}
              attacking={attacking || selAttack}
              blocking={blocking || selBlock}
              selected={selBlock}
              targetable={targetingPerm(perm.uid)}
              onClick={() => clickPerm(perm)}
              onInspect={() => setZoom({ kind: 'card', def: getCard(perm.cardId), perm, s })}
              registerRef={registerPerm(perm.uid)}
            />
          );
        })}
        {perms.length > 0 ? (
          <div className="flex flex-col gap-1 ml-1">
            {perms.map((perm) => (
              <PermView
                key={perm.uid}
                s={s}
                perm={perm}
                targetable={targetingPerm(perm.uid)}
                onClick={() => clickPerm(perm)}
                onInspect={() => setZoom({ kind: 'card', def: getCard(perm.cardId), perm, s })}
                registerRef={registerPerm(perm.uid)}
              />
            ))}
          </div>
        ) : null}
        {list.length === 0 && perms.length === 0 ? (
          <div className="text-xs italic px-2" style={{ color: 'var(--ink-dim)' }}>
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
        ref={(el) => {
          if (el) sovEls.current.set(player, el);
          else sovEls.current.delete(player);
        }}
        className={['panel sov-compact', mine ? 'sov-row' : 'sov-side', sovTargetable ? 'targetable' : ''].join(' ')}
        onClick={() => clickSovereign(player)}
      >
        <div className="flex items-center gap-2 min-w-0">
          <DomainSigil domain={sov.domain} size={22} />
          <div className="min-w-0">
            <div className="display text-sm font-bold truncate" style={{ color: mine ? 'var(--gold)' : 'var(--flame)' }}>
              {sov.name.split(',')[0]}
            </div>
            <div className="text-[9px] truncate" style={{ color: 'var(--ink-dim)' }}>
              {mine ? 'You' : `Astral Echo · AI Lv ${aiLevel}`}
            </div>
          </div>
        </div>
        <div className="flex-1 min-w-[110px]">
          <div className="chip chip-health mb-1" style={{ fontSize: 10.5 }}>
            <span className="dot" />
            Health <b className="gold">{Math.max(0, p.health)}</b>/{CFG.startingHealth}
          </div>
          <div className="hpbar">
            <div
              style={{ width: `${Math.max(0, Math.min(100, (p.health / CFG.startingHealth) * 100))}%` }}
            />
          </div>
        </div>
        <div className="flex gap-1.5 flex-wrap text-[10px] shrink-0">
          <span className="chip chip-essence" style={{ fontSize: 10.5 }}>
            <span className="dot" />
            Essence {p.essence}/{p.maxEssence}
            {p.tempEssence > 0 ? <span className="gold"> (+{p.tempEssence})</span> : null}
          </span>
          <span className="chip chip-echo" style={{ fontSize: 10.5 }}>
            <span className="dot" />
            ◈ {p.echoes}
          </span>
          <span className="chip" style={{ fontSize: 10.5, opacity: 0.8 }}>
            hand {p.hand.length} · deck {p.deck.length}
          </span>
        </div>
      </div>
    );
  };

  const stepLabel = s.phase === 'combat' && s.step ? (COMBAT_STEP_LABEL[s.step] ?? s.step) : null;

  return (
    <div className="game-shell" style={{ maxWidth: 1180, margin: '0 auto' }}>
      {/* header */}
      <header className="gt-header">
        <div className="display text-base gold shrink-0">Echoes of Eternity</div>
        <div className="phase-strip" title="Every turn: Creation → Combat → Dawn (turn ending)">
          {(['creation', 'combat', 'dawn'] as const).map((ph, i) => (
            <div
              key={ph}
              className={[
                'phase-seg',
                s.phase === ph ? 'active' : '',
                s.phase !== ph &&
                  ((s.phase === 'creation' && false) ||
                    (s.phase === 'combat' && i === 0) ||
                    (s.phase === 'dawn' && i < 2))
                  ? 'done'
                  : '',
              ].join(' ')}
            >
              {ph === 'creation' ? 'Creation' : ph === 'combat' ? 'Combat' : 'Dawn'}
            </div>
          ))}
          <span className="phase-step">
            {isMyTurn ? 'your turn' : "opponent's turn"}
            {stepLabel ? ` · ${stepLabel}` : ''}
          </span>
        </div>
        <div className="flex items-center gap-2 text-xs ml-auto">
          <span className="chip" style={{ fontSize: 11 }}>
            Turn <b className="gold">{s.turn}</b>
          </span>
          <select
            value={aiLevel}
            onChange={(e) => setAiLevel(Number(e.target.value) as AiLevel)}
            title="AI skill level (1 Beginner … 5 Expert)"
            style={{ background: 'rgba(0,0,0,.4)', border: '1px solid var(--gold-faint)', borderRadius: 6, padding: '4px 6px', color: 'var(--ink)', fontSize: 11 }}
          >
            {AI_LEVELS.map((l) => (
              <option key={l.level} value={l.level}>
                AI Lv {l.level} — {l.name}
              </option>
            ))}
          </select>
          <button className="btn btn-ghost" style={{ padding: '5px 10px' }} onClick={() => setShowLog((v) => !v)}>
            Log
          </button>
          <button className="btn btn-ghost" style={{ padding: '5px 10px' }} onClick={onExit}>
            Leave
          </button>
        </div>
      </header>
      <div className="divider" />

      {/* opponent zone: sovereign panel + battlefield */}
      <section className="gt-zone">
        {renderSovereignPanel(BOT)}
        <div className="panel-flat p-1.5 flex-1 overflow-x-auto">{renderCreatures(BOT)}</div>
      </section>

      {/* center strip: stack + combat */}
      <section className="gt-center">
        <div className="panel px-3 py-1.5 flex items-center gap-3 min-h-[42px] w-full">
          <div className="text-[9px] uppercase tracking-widest shrink-0" style={{ color: 'var(--ink-dim)' }}>
            Stack
          </div>
          {s.stack.length === 0 ? (
            <div className="text-xs italic flex-1" style={{ color: 'var(--ink-dim)' }}>
              {s.combat && attackerUidSet.size > 0
                ? `${attackerUidSet.size} attacker(s) declared${blockerUidSet.size > 0 ? ` · ${blockerUidSet.size} blocker(s)` : ''}`
                : 'empty'}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1 flex-1">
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
                    <span className="text-[9px]" style={{ color: 'var(--ink-dim)' }}>
                      {item.controller === HUMAN ? 'you' : 'opponent'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
          {zoom ? null : (
            <div className="text-[9px] shrink-0 hidden lg:block" style={{ color: 'var(--ink-dim)', opacity: 0.7 }}>
              tap / hold a card to magnify
            </div>
          )}
        </div>
      </section>

      {/* my battlefield */}
      <section className="gt-zone">
        <div className="panel-flat p-1.5 flex-1 overflow-x-auto" style={{ borderColor: 'rgba(212,175,55,0.28)' }}>
          {renderCreatures(HUMAN)}
        </div>
      </section>

      {/* my sovereign strip */}
      <section className="gt-zone" style={{ minHeight: 0 }}>
        {renderSovereignPanel(HUMAN)}
      </section>

      {/* hand */}
      <section className="gt-hand">
        <div className="panel p-1">
          <div className="hand">
            {me.hand.map((c) => {
              const play = handPlays.find((h) => h.inst.uid === c.uid)!;
              const def = getCard(c.cardId);
              const castable = play.opt.playable && pending?.kind === 'priority' && pending.player === HUMAN;
              return (
                <CardView
                  key={c.uid}
                  def={def}
                  playable={castable}
                  onClick={() => startCast(c.uid)}
                  dimmed={!play.opt.playable}
                  onInspect={() => setZoom({ kind: 'card', def })}
                />
              );
            })}
            {me.hand.length === 0 ? (
              <div className="text-xs italic px-3 py-4" style={{ color: 'var(--ink-dim)' }}>
                — empty hand —
              </div>
            ) : null}
          </div>
        </div>
      </section>

      {/* action bar */}
      <footer className="gt-actions">
        {pending?.kind === 'attackers' && pending.player === HUMAN ? (
          <>
            <span className="text-xs gold shrink-0">Declare attackers — tap your ready creatures</span>
            {guardCreatures(s, BOT).length > 0 ? (
              <span className="text-[10px] shrink-0" style={{ color: 'var(--flame)' }}>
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
            <span className="text-xs gold shrink-0">Declare blockers — tap a creature, then its attacker</span>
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
                <span key={i} className="chip" style={{ fontSize: 10 }}>
                  {getCard(bp.cardId).name} → {getCard(ap.cardId).name}
                </span>
              );
            })}
          </>
        ) : pending?.kind === 'discard-dawn' && pending.player === HUMAN ? null : (
          <>
            {pending?.player === HUMAN && pending?.kind === 'priority' ? (
              <>
                <span className="text-xs shrink-0" style={{ color: 'var(--ink-dim)' }}>
                  {isMyTurn && s.stack.length === 0
                    ? 'Your Creation — play cards, abilities and Ascendant Powers'
                    : pending.prompt}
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
            ◈ {SOVEREIGN_MAP[me.sovereignId]!.power.name} ({CFG.powerEchoCost} Echoes)
          </button>
        ) : null}
        {abilities
          .filter((a) => a.playable)
          .map((a) => (
            <button key={`${a.sourceUid}-${a.index}`} className="btn" onClick={() => abilityTargets(a.sourceUid, a.index)}>
              {a.cardName}: {a.name} ({a.costEssence}E{a.costEcho ? `+${a.costEcho}◈` : ''})
            </button>
          ))}
        <label className="text-[10px] flex items-center gap-1 shrink-0" style={{ color: 'var(--ink-dim)' }}>
          <input type="checkbox" checked={autoPass} onChange={(e) => setAutoPass(e.target.checked)} /> auto-pass
        </label>
        <label className="text-[10px] flex items-center gap-1 shrink-0" style={{ color: 'var(--ink-dim)' }}>
          <input type="checkbox" checked={botDelay} onChange={(e) => setBotDelay(e.target.checked)} /> AI pace
        </label>
        <button className="btn btn-danger btn-ghost" onClick={() => dispatch({ t: 'concede', player: HUMAN })}>
          Concede
        </button>
      </footer>

      {/* magnified card preview (left side) */}
      {zoom ? <CardZoom target={zoom} onClose={() => setZoom(null)} /> : null}

      {/* attacker / blocker arrows */}
      {arrows.length > 0 ? (
        <svg className="arrows-layer" aria-hidden="true">
          <defs>
            <marker id="arr-attack" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#ffd76b" />
            </marker>
            <marker id="arr-block" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#7fc4c9" />
            </marker>
          </defs>
          {arrows.map((ar, i) => {
            const dx = ar.x2 - ar.x1;
            const dy = ar.y2 - ar.y1;
            const len = Math.hypot(dx, dy) || 1;
            const ux = dx / len;
            const uy = dy / len;
            const x2 = ar.x2 - ux * 34; // stop at the card edge
            const y2 = ar.y2 - uy * 34;
            const cx = (ar.x1 + x2) / 2 - uy * len * 0.12;
            const cy = (ar.y1 + y2) / 2 + ux * len * 0.12;
            const isAttack = ar.kind === 'attack' || ar.kind === 'select-attack';
            const isSelect = ar.kind.startsWith('select');
            return (
              <g key={i}>
                <path
                  d={`M ${ar.x1} ${ar.y1} Q ${cx} ${cy} ${x2} ${y2}`}
                  className={isAttack ? 'arrow-attack' : 'arrow-block'}
                  strokeDasharray={isSelect ? '9 7' : undefined}
                  markerEnd={isAttack ? 'url(#arr-attack)' : 'url(#arr-block)'}
                />
                <circle cx={ar.x1} cy={ar.y1} r="4.5" className={isAttack ? 'arrow-attack-dot' : 'arrow-block-dot'} />
              </g>
            );
          })}
        </svg>
      ) : null}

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
              ? 'tap a spell on the stack to counter'
              : targeting.spec.kind === 'chosen-creature-or-sovereign'
                ? 'tap a creature or the enemy Sovereign'
                : 'tap a highlighted target'}
          </span>
          <button className="btn btn-ghost" onClick={() => setTargeting(null)}>
            Cancel (Esc)
          </button>
        </div>
      ) : null}

      {/* Dawn discard modal */}
      {pending?.kind === 'discard-dawn' && pending.player === HUMAN ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6" style={{ background: 'rgba(6,4,2,0.85)' }}>
          <div className="panel p-6 max-w-3xl">
            <div className="display text-lg gold mb-1">Dawn — hand limit</div>
            <div className="text-xs mb-4" style={{ color: 'var(--ink-dim)' }}>
              Discard {me.hand.length - CFG.handLimit} card{me.hand.length - CFG.handLimit === 1 ? '' : 's'} (tap to select)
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
                disabled={discardSel.length !== me.hand.length - CFG.handLimit}
                onClick={confirmDiscard}
              >
                Discard {discardSel.length}
              </button>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  const w = [...me.hand];
                  const picks: number[] = [];
                  for (let i = 0; i < me.hand.length - CFG.handLimit; i++) {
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
          className="fixed right-0 top-0 bottom-0 z-30 w-[320px] panel p-3 flex flex-col"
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
  // any castable card — Miracles/Interventions in response windows,
  // everything during own Creation — or any playable ability or Power
  const castable = s.players[player].hand.some((c) => canPlayCardNow(s, player, c.uid).playable);
  if (castable) return true;
  const ab = abilityOptions(s, player).some((a) => a.playable);
  if (ab) return true;
  return canPowerNow(s, player).ok;
}
