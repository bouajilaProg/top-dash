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
}

/**
 * @function useMobileLongPress
 * @description Detects a mobile long-press gesture on a touch target and invokes a
 * callback with the touch's starting coordinates once the configured delay elapses.
 * The gesture is cancelled automatically if the finger moves beyond `moveTolerancePx`
 * before the timer fires. Intended for surfaces that want long-press-to-open-menu
 * behavior (mirroring desktop right-click) without duplicating timer/ref plumbing
 * in every component that needs it.
 *
 * @returns Touch event handlers (`onTouchStart`, `onTouchMove`, `onTouchEnd`,
 * `onTouchCancel`) to spread directly onto the target element.
 */
export function useMobileLongPress({
  onLongPress,
  delayMs,
  moveTolerancePx = 10,
  vibrateOnTrigger = true,
}: UseMobileLongPressOptions): UseMobileLongPressResult {
  const longPressTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const touchStartPos = useRef<Point | null>(null);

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
      longPressTimer.current = setTimeout(() => {
        const start = touchStartPos.current;
        if (start) {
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

  return {
    onTouchStart,
    onTouchMove,
    onTouchEnd: cancelLongPress,
    onTouchCancel: cancelLongPress,
  };
}
