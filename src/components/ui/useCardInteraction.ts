'use client';

import { useRef } from 'react';
import { usePeekApi, type PeekSource } from './peek';

// ============================================================
// Touch-first card interaction: tap = act, long-press (450ms) =
// inspect. Works with touch, mouse and Apple Pencil (pointer
// events). Cancels on scroll/move; never double-activates.
//
// Magnification (phone-landscape): when a PeekContext with
// enabled=true is present and a `peek` provider is given, holding
// for PEEK_MS shows the magnified card (release closes it) and
// the longer 450ms hold still promotes to the full inspector.
// ============================================================

const LONG_PRESS_MS = 450;
const MOVE_TOLERANCE = 12; // px — larger for fingers
const PEEK_MS = 220; // hold-to-magnify, shorter than long-press

export function useCardInteraction({
  onTap,
  onLongPress,
  peek,
  disabled = false,
}: {
  onTap?: () => void;
  onLongPress?: () => void;
  /** provides the magnified payload (def [+ perm]); null disables peek */
  peek?: PeekSource;
  disabled?: boolean;
}) {
  const peekApi = usePeekApi();
  const peekAllowed = !!peek && !!peekApi?.enabled;

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const peekTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);
  const peeked = useRef(false);
  const start = useRef<{ x: number; y: number } | null>(null);

  const clear = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (peekTimer.current) {
      clearTimeout(peekTimer.current);
      peekTimer.current = null;
    }
  };

  const closePeek = () => {
    if (peeked.current) {
      peeked.current = false;
      peekApi?.close();
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    fired.current = false;
    peeked.current = false;
    start.current = { x: e.clientX, y: e.clientY };
    // the DOM node must be captured now — React nulls currentTarget
    // after the handler returns, and timers fire much later.
    const el = e.currentTarget as HTMLElement | null;
    if (peekAllowed && el) {
      clear();
      peekTimer.current = setTimeout(() => {
        peekTimer.current = null;
        if (disabled || !peek) return;
        const payload = peek();
        if (payload) {
          peeked.current = true;
          peekApi?.open({ ...payload, anchor: el.getBoundingClientRect() });
        }
      }, PEEK_MS);
    }
    if (onLongPress) {
      if (!peekAllowed) clear();
      timer.current = setTimeout(() => {
        timer.current = null;
        fired.current = true;
        onLongPress();
      }, LONG_PRESS_MS);
    } else if (!peekAllowed) {
      clear();
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (disabled || !start.current) return;
    if (fired.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    if (dx * dx + dy * dy > MOVE_TOLERANCE * MOVE_TOLERANCE) {
      clear();
      closePeek();
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (disabled) return;
    const wasLongPress = fired.current;
    const wasPeek = peeked.current;
    clear();
    closePeek();
    start.current = null;
    if (wasLongPress || wasPeek) return; // already handled by long-press / peek
    if (onTap) {
      e.preventDefault();
      onTap();
    }
  };

  const onPointerCancel = () => {
    clear();
    closePeek();
    start.current = null;
    fired.current = false;
  };

  const onPointerLeave = () => {
    clear();
    closePeek();
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
  };
}
