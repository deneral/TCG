'use client';

import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type {
  CardDef,
  BattleAssignment,
  GameAction,
  GameState,
  Perm,
  PlayerId,
  TargetSpec,
} from '@/lib/game/types';
import { createGame, applyAction, castTargetRequirement, counterTargetNeeded } from '@/lib/game/engine';
import { getCard, CARD_MAP } from '@/lib/game/registry';
import { canAttack, canBlock, guardCreatures } from '@/lib/game/battle';
import { canPlayCardNow, abilityOptions, validPermTargets } from '@/lib/game/legality';
import { profileAction, AI_LEVELS, type AiLevel } from '@/lib/ai/profiles';
import { mulberry } from '@/lib/util/rand';
import { expandDeck, type TestDeck } from '@/lib/game/decks';
import { CardInspector, type InspectState } from '@/components/ui/CardInspector';
import { CardPeek } from '@/components/ui/CardPeek';
import { PeekContext, type PeekApi, type PeekPayload } from '@/components/ui/peek';
import { useLayoutMode } from '@/components/ui/useLayoutMode';
import { MatchReport } from '@/components/MatchReport';
import { ChampionDisplay } from '@/components/game/ChampionDisplay';
import { PhaseBar } from '@/components/game/PhaseBar';
import { StackPanel } from '@/components/game/StackPanel';
import { BattlefieldZone } from '@/components/game/BattlefieldZone';
import { BattleOverlay } from '@/components/game/BattleOverlay';
import { HandRow } from '@/components/game/HandRow';
import { ActionBar } from '@/components/game/ActionBar';
import { CardView } from '@/components/CardView';
import { DOMAIN_THEMES } from '@/components/ui/tokens';

const HUMAN: PlayerId = 0;
const BOT: PlayerId = 1;

type Targeting =
  | {
      mode: 'cast';
      cardUid: number;
      cardName: string;
      spec: TargetSpec;
      counter?: 'intervention' | 'any' | null;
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
  /** starting options from the player's saved settings */
  options?: { aiLevel: AiLevel; autoPass: boolean; aiPace: 'fast' | 'normal' | 'slow' };
  /** called once when a match ends */
  onResult?: (result: 'win' | 'loss' | 'draw', turns: number, aiLevel: AiLevel) => void;
}

interface Ghost {
  key: string;
  x: number;
  y: number;
  w: number;
  h: number;
  name: string;
}
interface FloatNum {
  key: string;
  x: number;
  y: number;
  text: string;
  color: string;
}

export function GameTable({ deck, oppDeck, onExit, options, onResult }: Props) {
  const [s, setS] = useState<GameState | null>(null);
  const [targeting, setTargeting] = useState<Targeting | null>(null);
  const [selAttackers, setSelAttackers] = useState<BattleAssignment[]>([]);
  const [selBlocker, setSelBlocker] = useState<number | null>(null);
  const [blockAssign, setBlockAssign] = useState<{ blockerUid: number; attackerUid: number }[]>([]);
  const [discardSel, setDiscardSel] = useState<number[]>([]);
  const [showLog, setShowLog] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  /** two-step play: the first tap lifts a card, a second tap (or the Play button) casts it */
  const [armedUid, setArmedUid] = useState<number | null>(null);
  const [autoPass, setAutoPass] = useState(options?.autoPass ?? true);
  const [botDelay, setBotDelay] = useState(options?.aiPace !== 'fast');
  const [aiLevel, setAiLevel] = useState<AiLevel>(options?.aiLevel ?? 3);
  const reportedRef = useRef<GameState | null>(null);
  const [inspect, setInspectState] = useState<InspectState | null>(null);
  const [sovDetails, setSovDetailsState] = useState<PlayerId | null>(null);
  /** Graveyard inspector — which player's Graveyard is open (any time, incl. combat) */
  const [graveView, setGraveViewState] = useState<PlayerId | null>(null);
  const [confirmConcede, setConfirmConcede] = useState(false);
  /** uid of the spell just targeted by a counter (drives the stack's counter animation) */
  const [counteredUid, setCounteredUid] = useState<number | null>(null);
  /** uid of the Intervention currently being dragged from the hand (drag & drop casting) */
  const [dragUid, setDragUid] = useState<number | null>(null);
  const [ghosts, setGhosts] = useState<Ghost[]>([]);
  const [floats, setFloats] = useState<FloatNum[]>([]);
  /** device layout — 'phone-land' arms the compact layout + magnification */
  const layout = useLayoutMode();
  const phone = layout === 'phone-land';
  /** the magnified card held open by a press (iPhone landscape) */
  const [peekView, setPeekView] = useState<PeekPayload | null>(null);
  /** one-time coach for the hold-to-magnify gesture */
  const [peekHintDone, setPeekHintDone] = useState(false);

  // ---------- magnification (phone landscape) ----------
  // opening the full inspector (long-press) always replaces the transient
  // magnified view — enforced by these state-wrappers, not in effects.
  const peekApi: PeekApi = {
    enabled: phone,
    open: (payload) => {
      setPeekView(payload);
      setPeekHintDone(true); // the first magnification dismisses the gesture coach
    },
    close: () => setPeekView(null),
  };
  const setInspect = (x: InspectState | null) => {
    if (x !== null) setPeekView(null);
    setInspectState(x);
  };
  const setSovDetails = (x: PlayerId | null) => {
    if (x !== null) setPeekView(null);
    setSovDetailsState(x);
  };
  const setGraveView = (x: PlayerId | null) => {
    if (x !== null) setPeekView(null);
    setGraveViewState(x);
  };
  const logRef = useRef<HTMLDivElement>(null);
  const [seed] = useState(() => Math.floor(Math.random() * 1_000_000));
  const seedRef = useRef<number>(seed);
  const aiRand = useRef(mulberry(seed * 7 + 1));

  // anchors for battle arrows
  const permRefs = useRef(new Map<number, HTMLDivElement>());
  const sov0Ref = useRef<HTMLDivElement>(null);
  const sov1Ref = useRef<HTMLDivElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const lastRects = useRef(new Map<number, { x: number; y: number; w: number; h: number; name: string }>());
  const prevHealthRef = useRef<[number, number] | null>(null);
  const prevUidsRef = useRef<number[] | null>(null);

  // create the game once
  useEffect(() => {
    const game = createGame({
      deckA: expandDeck(deck),
      deckB: expandDeck(oppDeck),
      championA: deck.champion,
      championB: oppDeck.champion,
      seed: seedRef.current,
      humanPlayer: HUMAN,
      vsAi: true,
    });
    setS(game);
  }, [deck, oppDeck]);

  // report the result once per match (history persistence is the caller's concern)
  useEffect(() => {
    if (!s || s.winner === null || reportedRef.current === s || !onResult) return;
    reportedRef.current = s;
    const w = s.winner as unknown;
    onResult(w === HUMAN ? 'win' : w === BOT ? 'loss' : 'draw', s.turn, aiLevel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s?.winner]);

  // discard selections never leak between windows (hand-limit, chosen discard)
  useEffect(() => {
    setDiscardSel([]);
  }, [s?.pending]);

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
        botDelay ? (options?.aiPace === 'slow' ? 900 : 420) : 40,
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
  }, [s, autoPass, botDelay, aiLevel, options?.aiPace]);

  // auto-scroll the log
  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [s?.log.length, showLog]);

  // battle feedback: floating health numbers + destruction ghosts
  useLayoutEffect(() => {
    if (!s) return;
    const field = fieldRef.current;
    const cb = field?.getBoundingClientRect();

    // record current positions for ghost/arrow anchoring
    for (const [uid, el] of permRefs.current) {
      const r = el.getBoundingClientRect();
      const perm = s.battlefield.find((p) => p.uid === uid);
      if (perm && cb) {
        lastRects.current.set(uid, {
          x: r.left - cb.left,
          y: r.top - cb.top,
          w: r.width,
          h: r.height,
          name: getCard(perm.cardId).name,
        });
      }
    }

    // champion damage / heal floats
    const prevHealth = prevHealthRef.current;
    if (prevHealth && cb) {
      const spawns: FloatNum[] = [];
      ([HUMAN, BOT] as const).forEach((pl) => {
        const d = s.players[pl].health - prevHealth[pl];
        const sovEl = pl === 0 ? sov0Ref.current : sov1Ref.current;
        if (d !== 0 && sovEl) {
          const r = sovEl.getBoundingClientRect();
          spawns.push({
            key: `f${pl}-${Date.now()}-${Math.random()}`,
            x: r.left - cb.left + r.width / 2 - 16,
            y: r.top - cb.top + 6,
            text: d < 0 ? `−${-d}` : `+${d}`,
            color: d < 0 ? '#ff6b52' : '#8fd08f',
          });
        }
      });
      if (spawns.length > 0) {
        setFloats((f) => [...f, ...spawns]);
        setTimeout(
          () => setFloats((f) => f.filter((x) => !spawns.some((sp) => sp.key === x.key))),
          900,
        );
      }
    }
    prevHealthRef.current = [s.players[0].health, s.players[1].health];

    // destruction ghosts
    const nowUids = s.battlefield.map((p) => p.uid);
    const prevUids = prevUidsRef.current;
    if (prevUids && cb) {
      const gone = prevUids.filter((u) => !nowUids.includes(u));
      if (gone.length > 0) {
        const spawn: Ghost[] = [];
        for (const u of gone) {
          const last = lastRects.current.get(u);
          if (last) {
            spawn.push({
              key: `g${u}-${Date.now()}`,
              x: last.x,
              y: last.y,
              w: last.w,
              h: last.h,
              name: last.name,
            });
          }
          lastRects.current.delete(u);
          permRefs.current.delete(u);
        }
        if (spawn.length > 0) {
          setGhosts((g) => [...g, ...spawn]);
          setTimeout(
            () => setGhosts((g) => g.filter((x) => !spawn.some((sp) => sp.key === x.key))),
            700,
          );
        }
      }
    }
    prevUidsRef.current = nowUids;
  }, [s]);

  // Esc cancels targeting / closes overlays
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmConcede) setConfirmConcede(false);
        else if (graveView !== null) setGraveView(null);
        else if (sovDetails !== null) setSovDetails(null);
        else if (inspect) setInspect(null);
        else if (armedUid !== null) setArmedUid(null);
        else if (targeting) setTargeting(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmConcede, graveView, sovDetails, inspect, targeting, armedUid]);

  const dispatch = (action: GameAction) => {
    setS((prev) => (prev ? applyAction(prev, action) : prev));
  };

  // the coach also fades itself away after a while
  useEffect(() => {
    if (peekHintDone) return;
    const t = setTimeout(() => setPeekHintDone(true), 12_000);
    return () => clearTimeout(t);
  }, [peekHintDone]);
  if (!s) {
    return (
      <div className="h-[100dvh] flex items-center justify-center">
        <div className="display text-xl gold phase-banner">Summoning the Champion…</div>
      </div>
    );
  }

  const me = s.players[HUMAN];
  const pending = s.pending;

  // ---------- opening mulligan ----------
  const mulliganPending = s && s.pending?.kind === 'mulligan' ? s.pending : null;
  const myMulligan = mulliganPending && mulliganPending.player === HUMAN ? mulliganPending : null;
  const takeMulligan = (take: boolean) => {
    if (!myMulligan) return;
    dispatch({ t: 'mulligan', player: HUMAN, take });
  };

  // ---------- drag & drop Intervention casting ----------
  const dragDef = dragUid !== null ? getCard(me.hand.find((c) => c.uid === dragUid)?.cardId ?? '') : null;
  const dragNeedsTarget = !!dragDef && (!!castTargetRequirement(dragDef) || !!counterTargetNeeded(dragDef));
  const dragSpec = dragDef ? castTargetRequirement(dragDef) : null;
  const dragCounter = dragDef ? counterTargetNeeded(dragDef) : null;

  const castDragged = (targetUids: number[], targetPlayer?: PlayerId) => {
    if (dragUid === null) return;
    const uid = dragUid;
    setDragUid(null);
    dispatch({ t: 'playCard', cardUid: uid, targetUids, targetPlayer });
  };

  const dropOnPerm = (perm: Perm) => (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (dragUid === null || !dragDef) return;
    if (dragCounter) return; // counters drop on the stack, not the battlefield
    if (dragSpec && validTargetsFor(dragSpec).includes(perm.uid)) {
      castDragged([perm.uid]);
    }
  };

  const dropOnEnemyChampion = (e: React.DragEvent) => {
    e.preventDefault();
    if (dragUid === null || !dragDef) return;
    if (dragCounter) return;
    if (dragSpec?.kind === 'chosen-creature-or-champion') castDragged([], BOT);
  };

  const dropOnField = (e: React.DragEvent) => {
    e.preventDefault();
    if (dragUid === null || !dragDef) return;
    if (!dragNeedsTarget) castDragged([]);
  };

  const dropOnStack = (e: React.DragEvent) => {
    e.preventDefault();
    if (dragUid === null || !dragDef || !dragCounter) return;
    // counter the newest opposing spell on the stack
    const target = [...s.stack].reverse().find((st) => st.kind === 'spell' && st.controller !== HUMAN);
    if (target) {
      setCounteredUid(target.uid);
      setTimeout(() => setCounteredUid(null), 700);
      castDragged([target.uid]);
    }
  };

  const validTargetsFor = (spec: import('@/lib/game/types').TargetSpec): number[] =>
    s ? validPermTargets(s, HUMAN, spec) : [];

  // ---------- legality ----------
  const handPlays = new Map(me.hand.map((c) => [c.uid, canPlayCardNow(s, HUMAN, c.uid)]));
  const abilities = abilityOptions(s, HUMAN);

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
  // an armed card stops being armed as soon as it is no longer playable (phase or priority changed)
  const armed = armedUid !== null && handPlays.get(armedUid)?.playable ? armedUid : null;
  const startCast = (cardUid: number) => {
    const opt = handPlays.get(cardUid);
    if (!opt || !opt.playable) return;
    const def = getCard(me.hand.find((c) => c.uid === cardUid)!.cardId);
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
    // the source may be a battlefield permanent or the player's Champion
    const perm = s.battlefield.find((p) => p.uid === sourceUid);
    const champion = s.players.find((pl) => pl.champion.uid === sourceUid)?.champion;
    const cardId = perm?.cardId ?? champion?.cardId;
    if (!cardId) return;
    const def = getCard(cardId);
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

  // ---------- targeting ----------
  const validTargets: number[] = (() => {
    if (!targeting || !s) return [];
    if (targeting.mode === 'cast' && targeting.counter) {
      return s.stack.filter((st) => st.kind === 'spell').map((st) => st.uid);
    }
    return validPermTargets(s, HUMAN, targeting.spec);
  })();

  const championTargettable =
    !!targeting &&
    targeting.spec.kind === 'chosen-creature-or-champion' &&
    (targeting.mode === 'cast' || targeting.mode === 'ability');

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
        return [...prev, { uid: perm.uid, target: 'champion' }];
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
    if (selBlocker !== null && perm.controller === BOT) {
      const attackerUids = (s.battle?.attackers ?? []).map((a) => a.uid);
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
      setCounteredUid(uid); // the stack renders the countered spell shattering out
      setTimeout(() => setCounteredUid(null), 700);
      dispatch({ t: 'playCard', cardUid: targeting.cardUid, targetUids: [uid] });
      setTargeting(null);
    }
  };

  const clickChampion = (player: PlayerId) => {
    if (targeting?.mode === 'cast' && championTargettable && player === BOT) {
      dispatch({ t: 'playCard', cardUid: targeting.cardUid, targetUids: [], targetPlayer: player });
      setTargeting(null);
    } else if (targeting?.mode === 'ability' && championTargettable && player === BOT) {
      dispatch({ t: 'activate', sourceUid: targeting.sourceUid, index: targeting.index, targetUids: [], targetPlayer: player });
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

  const confirmChoiceDiscard = () => {
    if (pending?.kind !== 'discard') return;
    dispatch({ t: 'discard-choice', cardUids: discardSel });
    setDiscardSel([]);
  };

  const attackerUidSet = new Set((s.battle?.attackers ?? []).map((a) => a.uid));
  const blockerUidSet = new Set(Object.keys(s.battle?.blocks ?? {}).map(Number));

  // controller resolution for battle arrows: the destination Champion of an
  // attack is derived from the ATTACKER's actual controller (never the viewer's seat)
  const controllerMap = new Map<number, PlayerId>(s.battlefield.map((p) => [p.uid, p.controller]));
  const controllerOf = (uid: number): PlayerId | undefined => controllerMap.get(uid);

  const registerCard = (uid: number, el: HTMLDivElement | null) => {
    if (el) permRefs.current.set(uid, el);
    else permRefs.current.delete(uid);
  };

  const inspectPerm = (def: CardDef, perm: Perm) => {
    const notes: string[] = [];
    if (perm.sick) notes.push('summoning sickness');
    if (perm.exhausted) notes.push('exhausted');
    setInspect({ def, perm, stateNote: notes.length ? notes.join(' · ') : undefined });
  };

  const guardUids = new Set(guardCreatures(s, BOT).map((g) => g.uid));

  // creature slot props per side
  const creaturePropsFor = (player: PlayerId) => (perm: Perm) => {
    if (player === HUMAN) {
      const selAttack = selAttackers.find((a) => a.uid === perm.uid);
      const selBlock = selBlocker === perm.uid || blockAssign.some((b) => b.blockerUid === perm.uid);
      const isTargetable = validTargets.includes(perm.uid);
      const label = selAttack
        ? selAttack.target === 'champion'
          ? '→ champion'
          : '→ guard'
        : selBlock
          ? 'blocking'
          : blockerUidSet.has(perm.uid)
            ? 'blocking'
            : attackerUidSet.has(perm.uid)
              ? 'attacking'
              : perm.sick
                ? 'new'
                : '';
      return {
        attacking: attackerUidSet.has(perm.uid) || !!selAttack,
        blocking: blockerUidSet.has(perm.uid) || selBlock,
        selected: isTargetable || selBlock === true && selBlocker === perm.uid,
        targetable: isTargetable,
        label: label || undefined,
        onClick: () => clickPerm(perm),
        onInspect: (def: CardDef, p: Perm) => inspectPerm(def, p),
        dropTargettable: dragUid !== null && !!dragSpec && validTargetsFor(dragSpec).includes(perm.uid),
        onDrop: dropOnPerm(perm),
      };
    }
    const isTargetable = validTargets.includes(perm.uid);
    return {
      attacking: attackerUidSet.has(perm.uid),
      blocking: blockerUidSet.has(perm.uid),
      targetable: isTargetable,
      selected: false,
      label: guardUids.has(perm.uid) ? 'guard' : undefined,
      onClick: () => clickPerm(perm),
      onInspect: (def: CardDef, p: Perm) => inspectPerm(def, p),
      dropTargettable: dragUid !== null && !!dragSpec && validTargetsFor(dragSpec).includes(perm.uid),
      onDrop: dropOnPerm(perm),
    };
  };

  const noncreaturePropsFor = (player: PlayerId) => (perm: Perm) => {
    const isTargetable = validTargets.includes(perm.uid);
    const selBlock = player === HUMAN && (selBlocker === perm.uid || blockAssign.some((b) => b.blockerUid === perm.uid));
    return {
      targetable: isTargetable,
      selected: false,
      attacking: false,
      blocking: false,
      onClick: () => clickPerm(perm),
      onInspect: (def: CardDef, p: Perm) => inspectPerm(def, p),
      dropTargettable: dragUid !== null && !!dragSpec && validTargetsFor(dragSpec).includes(perm.uid),
      onDrop: dropOnPerm(perm),
      ...(selBlock ? { selected: true } : {}),
    };
  };

  const inPriorityWindow = pending?.kind === 'priority' && pending.player === HUMAN;

  const handDefs = me.hand.map((c) => ({ uid: c.uid, def: getCard(c.cardId) }));
  const playOptions = new Map(me.hand.map((c) => [c.uid, handPlays.get(c.uid)?.playable ?? false]));
  const draggableUids = new Set(
    handDefs
      .filter((c) => c.def.type === 'intervention' && (playOptions.get(c.uid) ?? false))
      .map((c) => c.uid),
  );

  return (
    <PeekContext.Provider value={peekApi}>
    <div
      className="game-shell match h-[100dvh] flex flex-col overflow-hidden"
      data-layout={layout}
    >
      {/* header */}
      <header className="game-header match-head shrink-0">
        <PhaseBar s={s} compact />
        <div className="flex items-center gap-2 shrink-0">
          <button className="btn btn-ghost btn-sm" onClick={() => setShowLog((v) => !v)} aria-label="Toggle game log">
            Log
          </button>
          <button className="btn btn-ghost btn-sm" onClick={() => setMenuOpen(true)} aria-label="Match menu" aria-haspopup="dialog">
            ⋯ Menu
          </button>
        </div>
      </header>

      {menuOpen ? (
        <div className="modal" role="dialog" aria-modal="true" aria-label="Match menu" onClick={() => setMenuOpen(false)}>
          <div className="panel match-menu" onClick={(e) => e.stopPropagation()}>
            <div className="display gold" style={{ fontSize: 18, marginBottom: 10 }}>Match menu</div>
            <label className="match-menu-row">
              <span>AI skill</span>
              <select className="ctl" value={aiLevel} onChange={(e) => setAiLevel(Number(e.target.value) as AiLevel)} aria-label="AI skill level">
                {AI_LEVELS.map((l) => (
                  <option key={l.level} value={l.level}>AI {l.level} — {l.name}</option>
                ))}
              </select>
            </label>
            <button className="match-menu-row" role="switch" aria-checked={autoPass} onClick={() => setAutoPass((v) => !v)}>
              <span>Auto-pass empty priority windows</span><b>{autoPass ? 'On' : 'Off'}</b>
            </button>
            <button className="match-menu-row" role="switch" aria-checked={botDelay} onClick={() => setBotDelay((v) => !v)}>
              <span>Opponent thinking delay</span><b>{botDelay ? 'On' : 'Off'}</b>
            </button>
            <button className="match-menu-row" onClick={() => { setMenuOpen(false); setConfirmConcede(true); }}>
              <span style={{ color: '#e9806e' }}>Concede</span>
            </button>
            <button className="match-menu-row" onClick={onExit}>
              <span>Leave match</span>
            </button>
            <button className="btn btn-primary" style={{ marginTop: 10 }} onClick={() => setMenuOpen(false)}>Resume</button>
          </div>
        </div>
      ) : null}

      {/* battlefield */}
      <div
        ref={fieldRef}
        className="relative flex-1 flex flex-col gap-2 min-h-0 match-field"
        onClick={() => armedUid !== null && setArmedUid(null)}
        onDragOver={(e) => {
          if (dragUid !== null) e.preventDefault();
        }}
        onDrop={dropOnField}
      >
        {/* opponent row */}
        <div className="bf-row flex gap-2 items-stretch flex-1">
          <ChampionDisplay
            s={s}
            player={BOT}
            aiLevelName={`AI Lv ${aiLevel}`}
            onClick={() => clickChampion(BOT)}
            onInspect={() => setSovDetails(BOT)}
            onOpenGrave={setGraveView}
            targetable={championTargettable && targeting !== null}
            bannerRef={sov1Ref}
            dropTargettable={dragUid !== null && dragSpec?.kind === 'chosen-creature-or-champion'}
            onDrop={dropOnEnemyChampion}
          />
          <div className="zone flex-1 p-2 pt-4 min-w-0">
            <span className="zone-label">Enemy Forces</span>
            <BattlefieldZone
              s={s}
              player={BOT}
              creatureProps={creaturePropsFor(BOT)}
              noncreatureProps={noncreaturePropsFor(BOT)}
              registerCard={registerCard}
            />
          </div>
        </div>

        {/* center strip: the graphical spell stack — the rift between the two forces */}
        <div
          className={['match-rift flex items-center rift-band', s.stack.length > 0 ? 'rift-open' : ''].join(' ')}
          onDragOver={(e) => {
            if (dragUid !== null && dragCounter) e.preventDefault();
          }}
          onDrop={dropOnStack}
          title={dragCounter ? 'Drop here to counter the newest enemy spell' : undefined}
        >
          <div className="panel px-3 py-2 flex items-center gap-3 w-full" style={{ maxWidth: 860, margin: '0 auto' }}>
            <StackPanel
              s={s}
              validCounterTargets={validTargets}
              onStackItemClick={clickStackItem}
              onInspectItem={(item) => {
                // spells & sourced abilities open the card inspector;
                // Champion-zone abilities open the acting Champion's details
                if (item.fromChampion) {
                  setSovDetails(item.controller);
                } else if (item.cardId && CARD_MAP[item.cardId]) {
                  setInspect({ def: CARD_MAP[item.cardId] });
                }
              }}
              attackerCount={attackerUidSet.size}
              blockerCount={blockerUidSet.size}
              myId={HUMAN}
              counteredUid={counteredUid}
            />
          </div>
        </div>

        {/* player row */}
        <div className="bf-row flex gap-2 items-stretch flex-1">
          <ChampionDisplay
            s={s}
            player={HUMAN}
            aiLevelName="You"
            onClick={() => clickChampion(HUMAN)}
            onInspect={() => setSovDetails(HUMAN)}
            onOpenGrave={setGraveView}
            bannerRef={sov0Ref}
          />
          <div className="zone flex-1 p-2 pt-4 min-w-0">
            <span className="zone-label">Your Forces</span>
            <BattlefieldZone
              s={s}
              player={HUMAN}
              creatureProps={creaturePropsFor(HUMAN)}
              noncreatureProps={noncreaturePropsFor(HUMAN)}
              registerCard={registerCard}
            />
          </div>
        </div>

        {/* battle arrows + destruction ghosts + damage floats */}
        <BattleOverlay
          containerRef={fieldRef}
          anchorsRef={permRefs}
          championRef0={sov0Ref}
          championRef1={sov1Ref}
          battle={s.battle}
          controllerOf={controllerOf}
          provisionalBlocks={blockAssign}
        />
        {ghosts.map((g) => (
          <div key={g.key} className="perm-ghost" style={{ left: g.x, top: g.y, width: g.w, height: g.h }}>
            <span style={{ fontSize: 11, color: '#e8b08a', fontFamily: 'var(--serif)' }}>☠ {g.name}</span>
          </div>
        ))}
        {floats.map((f) => (
          <span key={f.key} className="float-num" style={{ left: f.x, top: f.y, color: f.color }}>
            {f.text}
          </span>
        ))}
      </div>

      {/* hand + action bar */}
      <div className="match-bottom shrink-0 flex flex-col">
        <div className="match-hand flex flex-col">
          {armed !== null ? (
            <button
              className="btn btn-primary match-play-btn"
              onClick={() => {
                const u = armed;
                setArmedUid(null);
                startCast(u);
              }}
            >
              Play {getCard(me.hand.find((c) => c.uid === armed)?.cardId ?? '').name} ▸
            </button>
          ) : null}
          <HandRow
            hand={handDefs}
            playOptions={playOptions}
            selectedUid={targeting?.mode === 'cast' ? targeting.cardUid : armed}
            onTapCard={(uid) => {
              const playable = handPlays.get(uid)?.playable;
              if (playable && armed !== uid) setArmedUid(uid);
              else {
                setArmedUid(null);
                startCast(uid);
              }
            }}
            onInspectCard={(def) => setInspect({ def })}
            inWindow={!!inPriorityWindow}
            draggableUids={draggableUids}
            onCardDragStart={(uid) => {
              setArmedUid(null);
              setTargeting(null);
              setDragUid(uid);
              setPeekView(null); // dragging always ends magnification
            }}
            onCardDragEnd={() => setDragUid(null)}
            compact={phone}
          />
        </div>
        <div className="divider my-1.5 shrink-0" />
        <ActionBar
          s={s}
          me={HUMAN}
          selAttackers={selAttackers}
          blockAssign={blockAssign}
          onPass={() => dispatch({ t: 'pass' })}
          onEndTurn={fastForward}
          onConfirmAttackers={confirmAttackers}
          onSkipAttackers={() => {
            dispatch({ t: 'attackers', attacks: [] });
            setSelAttackers([]);
          }}
          onConfirmBlockers={confirmBlockers}
          onTakeHit={() => {
            dispatch({ t: 'blockers', blocks: [] });
            setBlockAssign([]);
          }}
          onAbility={abilityTargets}
          abilities={abilities}
        />
      </div>

      {/* opening mulligan — redraw your starting hand at an escalating Health cost */}
      {myMulligan ? (
        <div className="fixed inset-0 z-[90] flex items-center justify-center p-4" style={{ background: 'rgba(5,4,2,0.92)' }}>
          <div className="panel p-5 max-w-5xl w-full max-h-[94dvh] overflow-y-auto">
            <div className="flex items-center justify-between gap-3 mb-1">
              <div>
                <div className="display text-2xl gold">Draw your hand</div>
                <div className="text-xs mt-1" style={{ color: 'var(--ink-dim)' }}>
                  You command <b style={{ color: 'var(--gold)' }}>{getCard(me.champion.cardId).name}</b>.{' '}
                  {me.mulligans === 0
                    ? 'Keep this starting hand, or shuffle it back and redraw — the first redraw costs Health.'
                    : `Redraws taken: ${me.mulligans}. Each further redraw costs more Health.`}
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className="num text-lg" style={{ color: me.health > 20 ? '#8fd08f' : '#ff9a7a' }}>
                  {me.health}/{27}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--ink-dim)' }}>your Health</div>
              </div>
            </div>
            <div className="divider my-3" />
            <div className="flex flex-wrap gap-3 justify-center mb-4">
              {me.hand.map((c) => {
                const def = getCard(c.cardId);
                return <CardView key={c.uid} def={def} size="sm" onInspect={() => setInspect({ def })} />;
              })}
            </div>
            <div className="flex justify-end gap-2">
              <button className="btn btn-primary" onClick={() => takeMulligan(false)}>
                Keep this hand
              </button>
              <button
                className="btn"
                disabled={myMulligan.mulliganCost === undefined || me.health - (myMulligan.mulliganCost ?? 0) < 1}
                onClick={() => takeMulligan(true)}
                title={myMulligan.mulliganCost === undefined ? 'No redraws left' : `Redraw: shuffle these 5 back, draw 5 fresh, lose ${myMulligan.mulliganCost} Health`}
              >
                {myMulligan.mulliganCost === undefined
                  ? 'No redraws left'
                  : `Redraw — pay ${myMulligan.mulliganCost} Health`}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* targeting banner */}
      {targeting ? (
        <div
          className="targeting-banner fixed top-0 inset-x-0 z-40 py-2 px-4 flex items-center justify-center gap-4 safe-pad"
          style={{ background: 'rgba(10,7,4,0.94)', borderBottom: '1px solid var(--gold-line)' }}
        >
          <span className="text-xs gold display">
            {targeting.mode === 'cast'
              ? `Cast ${targeting.cardName}`
              : `${targeting.cardName} — ${targeting.abilityName}`}
          </span>
          <span className="text-[11px]" style={{ color: 'var(--ink-dim)' }}>
            {targeting.mode === 'cast' && targeting.counter
              ? 'tap a highlighted spell on the stack to counter it'
              : targeting.spec.kind === 'chosen-creature-or-champion'
                ? 'tap a highlighted creature — or the enemy Champion'
                : 'tap a highlighted target'}
          </span>
          <button className="btn btn-ghost btn-sm" onClick={() => setTargeting(null)}>
            Cancel (Esc)
          </button>
        </div>
      ) : null}

      {/* dawn discard modal */}
      {pending?.kind === 'discard-dusk' && pending.player === HUMAN ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(6,4,2,0.88)' }}>
          <div className="panel p-5 max-w-4xl w-full max-h-[92dvh] overflow-y-auto">
            <div className="display text-lg gold mb-1">Dawn — hand limit</div>
            <div className="text-xs mb-4" style={{ color: 'var(--ink-dim)' }}>
              Discard {me.hand.length - 7} card{me.hand.length - 7 === 1 ? '' : 's'} — tap to select, long-press to inspect
            </div>
            <div className="flex flex-wrap gap-3 justify-center">
              {me.hand.map((c) => {
                const def = getCard(c.cardId);
                const picked = discardSel.includes(c.uid);
                return (
                  <CardView
                    key={c.uid}
                    def={def}
                    dimmed={picked}
                    size={phone ? 'sm' : 'md'}
                    onClick={() =>
                      setDiscardSel((prev) =>
                        prev.includes(c.uid) ? prev.filter((x) => x !== c.uid) : [...prev, c.uid],
                      )
                    }
                    onInspect={() => setInspect({ def })}
                  />
                );
              })}
            </div>
            <div className="modal-actions mt-5 flex justify-end gap-2">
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

      {/* chosen-discard modal — "discard a card" (your choice) from a resolving effect */}
      {pending?.kind === 'discard' && pending.player === HUMAN ? (
        (() => {
          const n = pending.n ?? 1;
          return (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(6,4,2,0.88)' }}>
              <div className="panel p-5 max-w-4xl w-full max-h-[92dvh] overflow-y-auto">
                <div className="display text-lg gold mb-1">Discard {n} card{n === 1 ? '' : 's'}</div>
                <div className="text-xs mb-4" style={{ color: 'var(--ink-dim)' }}>
                  {pending.prompt} — tap to select, long-press to inspect
                </div>
                <div className="flex flex-wrap gap-3 justify-center">
                  {me.hand.map((c) => {
                    const def = getCard(c.cardId);
                    const picked = discardSel.includes(c.uid);
                    return (
                      <CardView
                        key={c.uid}
                        def={def}
                        dimmed={picked}
                        size={phone ? 'sm' : 'md'}
                        onClick={() =>
                          setDiscardSel((prev) =>
                            prev.includes(c.uid)
                              ? prev.filter((x) => x !== c.uid)
                              : prev.length < n
                                ? [...prev, c.uid]
                                : prev,
                          )
                        }
                        onInspect={() => setInspect({ def })}
                      />
                    );
                  })}
                </div>
                <div className="modal-actions mt-5 flex justify-end gap-2">
                  <button
                    className="btn btn-primary"
                    disabled={discardSel.length !== n}
                    onClick={confirmChoiceDiscard}
                  >
                    Discard {discardSel.length}
                  </button>
                  <button
                    className="btn btn-ghost"
                    onClick={() => {
                      const w = [...me.hand];
                      const picks: number[] = [];
                      for (let i = 0; i < n; i++) {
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
          );
        })()
      ) : null}

      {/* Graveyard inspector — both players, any time during the match (incl. combat) */}
      {graveView !== null ? (
        (() => {
          const gp = s.players[graveView];
          const gDef = getCard(gp.champion.cardId);
          const theme = DOMAIN_THEMES[gDef.domain];
          return (
            <div
              className="fixed inset-0 z-[70] flex items-center justify-center p-4"
              style={{ background: 'rgba(4,3,2,0.84)', backdropFilter: 'blur(2px)' }}
              onClick={() => setGraveView(null)}
              role="dialog"
              aria-modal="true"
              aria-label={`${gDef.name} Graveyard`}
            >
              <div className="panel p-5 w-[720px] max-w-full max-h-[92dvh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="display text-xl" style={{ color: theme.soft }}>
                      {gDef.name.split(',')[0]} — Graveyard
                    </div>
                    <div className="text-xs mt-1" style={{ color: 'var(--ink-dim)' }}>
                      {gp.graveyard.length} card{gp.graveyard.length === 1 ? '' : 's'} · {gp.exile.length} exiled · tap a card to inspect
                    </div>
                  </div>
                  <button className="btn btn-ghost btn-sm" onClick={() => setGraveView(null)} aria-label="Close Graveyard">
                    ✕ Close
                  </button>
                </div>
                <div className="divider my-3" />
                {gp.graveyard.length === 0 ? (
                  <div className="text-xs italic" style={{ color: 'var(--ink-dim)' }}>
                    The Graveyard is empty.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-3 justify-start">
                    {gp.graveyard.map((c) => {
                      const def = getCard(c.cardId);
                      return <CardView key={c.uid} def={def} size="sm" onInspect={() => setInspect({ def })} />;
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })()
      ) : null}

      {/* log drawer */}
      {showLog ? (
        <div
          className="fixed right-0 top-0 bottom-0 z-30 w-[340px] panel p-3 flex flex-col safe-pad"
          style={{ borderRadius: 0, maxWidth: '85vw' }}
        >
          <div className="flex items-center justify-between mb-2">
            <span className="display gold text-sm">Game log</span>
            <button className="btn btn-ghost btn-sm" onClick={() => setShowLog(false)} aria-label="Close log">
              ✕
            </button>
          </div>
          <div ref={logRef} className="flex-1 overflow-y-auto flex flex-col gap-1.5 pr-1">
            {s.log.map((l, i) => (
              <div key={i} className={`logline logline-${l.kind}`}>
                <span className="gold num" style={{ fontSize: 10, marginRight: 4 }}>
                  {l.turn}
                </span>
                {l.text}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {/* champion details modal */}
      {sovDetails !== null ? (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4"
          style={{ background: 'rgba(4,3,2,0.82)', backdropFilter: 'blur(3px)' }}
          onClick={() => setSovDetails(null)}
          role="dialog"
          aria-modal="true"
        >
          <div className="panel p-5 w-[560px] max-w-full max-h-[92dvh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            {(() => {
              const p = s.players[sovDetails];
              const def = getCard(p.champion.cardId);
              const theme = DOMAIN_THEMES[def.domain];
              const sovAbilities = def.activated ?? [];
              return (
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="display text-xl" style={{ color: theme.soft }}>{def.name}</div>
                    <button className="btn btn-ghost btn-sm" onClick={() => setSovDetails(null)} aria-label="Close">
                      ✕ Close
                    </button>
                  </div>
                  <div className="text-xs mb-3" style={{ color: 'var(--ink-dim)' }}>
                    Champion — commands from the Champion zone · {def.type === 'creature' ? `${def.atk}/${def.hp}` : ''}
                  </div>
                  <div className="divider mb-3" />
                  {def.static ? (
                    <>
                      <div className="text-sm mb-1 display" style={{ color: 'var(--gold)' }}>Passive — always active</div>
                      <div className="text-xs mb-3" style={{ color: 'var(--ink-soft)' }}>{def.static.text}</div>
                    </>
                  ) : null}
                  {sovAbilities.length > 0 ? (
                    <>
                      <div className="text-sm mb-1 display" style={{ color: 'var(--gold)' }}>Champion abilities</div>
                      {sovAbilities.map((ab) => (
                        <div key={ab.name} className="mb-2">
                          <div className="text-xs" style={{ color: 'var(--ink-soft)' }}>
                            <b>{ab.name}</b>{' '}
                            {ab.essence ? `(${ab.essence} Essence)` : ''}
                            {ab.oncePerTurn ? ' · once per turn' : ''}
                            {ab.exhaust ? ' · exhausts the Champion' : ''}
                            {' — '}{ab.text}
                          </div>
                        </div>
                      ))}
                    </>
                  ) : (
                    <div className="text-xs mb-3" style={{ color: 'var(--ink-dim)' }}>
                      This Champion has no activated abilities.
                    </div>
                  )}
                  {def.text ? (
                    <div className="text-xs italic mb-3" style={{ color: 'var(--ink-dim)' }}>On the battlefield: {def.text}</div>
                  ) : null}
                  {def.flavor ? (
                    <div className="text-xs italic" style={{ color: 'var(--ink-dim)' }}>“{def.flavor}”</div>
                  ) : null}
                </div>
              );
            })()}
          </div>
        </div>
      ) : null}

      {/* concede confirmation */}
      {confirmConcede ? (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-4" style={{ background: 'rgba(4,3,2,0.8)' }}>
          <div className="panel p-6 w-[380px] max-w-full text-center">
            <div className="display text-lg mb-2" style={{ color: 'var(--flame)' }}>Concede the duel?</div>
            <div className="text-xs mb-5" style={{ color: 'var(--ink-dim)' }}>
              Your Champion will withdraw and the match ends.
            </div>
            <div className="flex justify-center gap-2">
              <button className="btn btn-danger" onClick={() => { setConfirmConcede(false); dispatch({ t: 'concede', player: HUMAN }); }}>
                Concede
              </button>
              <button className="btn btn-ghost" onClick={() => setConfirmConcede(false)}>
                Keep fighting
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* card inspection */}
      <CardInspector inspection={inspect} onClose={() => setInspect(null)} />

      {/* hold-to-magnify overlay (phone landscape) */}
      {peekView ? (
        <CardPeek s={s} payload={peekView} onClose={() => setPeekView(null)} />
      ) : null}

      {/* one-time gesture coach for the compact layout — purely informative:
          pointer-events:none so it can never swallow a press aimed at a card
          (on the smallest phones it floats over the hand fan); it fades after
          12s and the first magnification dismisses it immediately. */}
      {phone && !peekHintDone && !peekView ? (
        <div className="peek-coach" role="status">
          Hold any card to magnify it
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
                championA: deck.champion,
                championB: oppDeck.champion,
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
    </PeekContext.Provider>
  );
}

function hasAnyResponse(s: GameState, player: PlayerId): boolean {
  if (s.stack.length > 0) {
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
