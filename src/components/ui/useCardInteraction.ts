'use client';

import { useRef } from 'react';

// ============================================================
// Touch-first card interaction: tap = act, long-press (450ms) =
// inspect. Works with touch, mouse and Apple Pencil (pointer
// events). Cancels on scroll/move; never double-activates.
// ============================================================

const LONG_PRESS_MS = 450;
const MOVE_TOLERANCE = 12; // px — larger for fingers

export function useCardInteraction({
  onTap,
  onLongPress,
  disabled = false,
}: {
  onTap?: () => void;
  onLongPress?: () => void;
  disabled?: boolean;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fired = useRef(false);
  const start = useRef<{ x: number; y: number } | null>(null);

  const clear = () => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    fired.current = false;
    start.current = { x: e.clientX, y: e.clientY };
    if (onLongPress) {
      clear();
      timer.current = setTimeout(() => {
        timer.current = null;
        fired.current = true;
        onLongPress();
      }, LONG_PRESS_MS);
    }
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (disabled || !start.current || fired.current) return;
    const dx = e.clientX - start.current.x;
    const dy = e.clientY - start.current.y;
    if (dx * dx + dy * dy > MOVE_TOLERANCE * MOVE_TOLERANCE) {
      clear();
    }
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (disabled) return;
    const wasLongPress = fired.current;
    clear();
    start.current = null;
    if (wasLongPress) return; // already handled by long-press
    if (onTap) {
      e.preventDefault();
      onTap();
    }
  };

  const onPointerCancel = () => {
    clear();
    start.current = null;
    fired.current = false;
  };

  const onPointerLeave = () => {
    clear();
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onPointerLeave,
  };
}
