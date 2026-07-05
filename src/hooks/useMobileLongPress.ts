import { useCallback, useRef } from "react";

interface Point {
  x: number;
  y: number;
}

interface UseMobileLongPressOptions {
  /** Called with the touch start coordinates once the long-press threshold is reached. */
  onLongPress: (position: Point) => void;
  /** How long (ms) the user must hold before the long-press fires. */
  delayMs: number;
  /** How far (px) the touch can move before the long-press is cancelled. Defaults to 10. */
  moveTolerancePx?: number;
  /** Whether to trigger a short haptic buzz when the long-press fires. Defaults to true. */
  vibrateOnTrigger?: boolean;
}

interface UseMobileLongPressResult {
  onTouchStart: (e: React.TouchEvent) => void;
  onTouchMove: (e: React.TouchEvent) => void;
  onTouchEnd: () => void;
  onTouchCancel: () => void;
  /**
   * Call this from a click/tap handler to check whether the tap was actually
   * the tail end of a long press (in which case the caller should usually no-op
   * instead of treating it as a normal click). Returns true at most once per
   * long-press — calling it resets the flag.
   */
  consumeLongPress: () => boolean;
}

/**
 * @function useMobileLongPress
 * @description Detects a mobile long-press gesture on a touch target and invokes a
 * callback with the touch's starting coordinates once the configured delay elapses.
 * The gesture is cancelled automatically if the finger moves beyond `moveTolerancePx`
 * before the timer fires. Also tracks whether a long press just fired via
 * `consumeLongPress()`, so callers can suppress the click that follows a touch
 * sequence which was actually a long press. Shared by both the app grid background
 * (long-press opens a "grid" menu) and individual app items (long-press opens an
 * "item" menu and suppresses the "launch app" click) so the timer/ref plumbing
 * only lives in one place.
 *
 * @returns Touch event handlers (`onTouchStart`, `onTouchMove`, `onTouchEnd`,
 * `onTouchCancel`) to spread directly onto the target element, plus `consumeLongPress`.
 */
export function useMobileLongPress({
  onLongPress,
  delayMs,
  moveTolerancePx = 10,
  vibrateOnTrigger = true,
}: UseMobileLongPressOptions): UseMobileLongPressResult {
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartPos = useRef<Point | null>(null);
  const longPressTriggered = useRef(false);

  /**
   * @function cancelLongPress
   * @description Clears any pending long-press timer, aborting the gesture in progress.
   */
  const cancelLongPress = useCallback(() => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  }, []);

  /**
   * @function onTouchStart
   * @description Records the initial touch position and starts the long-press timer.
   */
  const onTouchStart = useCallback(
    (e: React.TouchEvent) => {
      const t = e.touches[0];
      touchStartPos.current = { x: t.clientX, y: t.clientY };
      longPressTriggered.current = false;
      longPressTimer.current = setTimeout(() => {
        const start = touchStartPos.current;
        if (start) {
          longPressTriggered.current = true;
          onLongPress(start);
          if (vibrateOnTrigger && navigator.vibrate) navigator.vibrate(15);
        }
      }, delayMs);
    },
    [onLongPress, delayMs, vibrateOnTrigger]
  );

  /**
   * @function onTouchMove
   * @description Cancels the pending long-press if the touch drifts past the move tolerance.
   */
  const onTouchMove = useCallback(
    (e: React.TouchEvent) => {
      const t = e.touches[0];
      const start = touchStartPos.current;
      if (
        start &&
        Math.abs(t.clientX - start.x) > moveTolerancePx &&
        Math.abs(t.clientY - start.y) > moveTolerancePx
      ) {
        cancelLongPress();
      }
    },
    [cancelLongPress, moveTolerancePx]
  );

  /**
   * @function consumeLongPress
   * @description Returns whether a long press just fired, resetting the flag so it
   * only reports true once per gesture. Meant to be checked at the top of a click
   * handler on the same element, since mobile browsers dispatch a synthetic click
   * after a touch sequence ends even when that touch sequence was a long press.
   */
  const consumeLongPress = useCallback(() => {
    if (longPressTriggered.current) {
      longPressTriggered.current = false;
      return true;
    }
    return false;
  }, []);

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd: cancelLongPress,
    onTouchCancel: cancelLongPress,
    consumeLongPress,
  };
}
