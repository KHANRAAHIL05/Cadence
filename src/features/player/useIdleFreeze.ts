/**
 * Tracks user inactivity inside a full-screen player view without letting
 * parent re-renders (such as audio currentTime ticks) reset the countdown.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_IDLE_MS = 10000;

interface UseIdleFreezeOptions {
  active: boolean;
  idleMs?: number;
  onEscape?: () => void;
}

export function useIdleFreeze({
  active,
  idleMs = DEFAULT_IDLE_MS,
  onEscape,
}: UseIdleFreezeOptions) {
  const [isFrozen, setIsFrozen] = useState(false);
  const timerRef = useRef<number | null>(null);
  const manualLockUntilRef = useRef<number>(0);
  const onEscapeRef = useRef(onEscape);

  // Keep latest Escape handler without adding it to the effect dependency list.
  useEffect(() => {
    onEscapeRef.current = onEscape;
  }, [onEscape]);

  const scheduleFreeze = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setIsFrozen(true);
    }, idleMs);
  }, [idleMs]);

  const triggerFreeze = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    // Brief grace period so pointer release after tapping the snowflake button
    // does not immediately thaw the preview.
    manualLockUntilRef.current = Date.now() + 700;
    setIsFrozen(true);
  }, []);

  useEffect(() => {
    if (!active) {
      setIsFrozen(false);
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    scheduleFreeze();

    const handleWake = () => {
      if (Date.now() < manualLockUntilRef.current) return;
      setIsFrozen(false);
      scheduleFreeze();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && onEscapeRef.current) {
        onEscapeRef.current();
        return;
      }
      handleWake();
    };

    const events: Array<keyof WindowEventMap> = [
      'pointermove',
      'pointerdown',
      'wheel',
      'touchstart',
    ];
    events.forEach((ev) => window.addEventListener(ev, handleWake, { passive: true }));
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      events.forEach((ev) => window.removeEventListener(ev, handleWake));
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [active, scheduleFreeze]);

  return { isFrozen, triggerFreeze };
}
