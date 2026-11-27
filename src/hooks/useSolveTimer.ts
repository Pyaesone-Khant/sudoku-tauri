import { useCallback, useEffect, useRef, useState } from 'react';
import type { SudokuClient } from '../api/sudokuClient';
import type { AppStateSnapshot } from '../api/types';

/** Active Solve Time ticker with periodic 5-second sync to Rust. */
export interface SolveTimerController {
  pendingElapsedSecs: number;
  flushElapsedTime: () => Promise<void>;
  resetPendingElapsed: () => void;
}

/**
 * Ticks local visual Solve Time once per second while `isActive` is true,
 * periodically flushing elapsed seconds to the authoritative Rust engine.
 */
export function useSolveTimer(
  isActive: boolean,
  client: SudokuClient,
  onSyncedSnapshot: (snapshot: AppStateSnapshot) => void,
): SolveTimerController {
  const [pendingElapsedSecs, setPendingElapsedSecs] = useState(0);
  const pendingElapsedRef = useRef(0);
  pendingElapsedRef.current = pendingElapsedSecs;

  const resetPendingElapsed = useCallback(() => {
    pendingElapsedRef.current = 0;
    setPendingElapsedSecs(0);
  }, []);

  const flushElapsedTime = useCallback(async () => {
    const delta = pendingElapsedRef.current;
    if (delta <= 0) {
      return;
    }
    pendingElapsedRef.current = 0;
    setPendingElapsedSecs(0);
    try {
      const updated = await client.syncSolveTime(delta);
      onSyncedSnapshot(updated);
    } catch {
      // Ignore transient timer sync failures if game paused concurrently.
    }
  }, [client, onSyncedSnapshot]);

  useEffect(() => {
    if (!isActive) {
      return;
    }
    const interval = window.setInterval(() => {
      pendingElapsedRef.current += 1;
      setPendingElapsedSecs(pendingElapsedRef.current);
      if (pendingElapsedRef.current >= 5) {
        void flushElapsedTime();
      }
    }, 1000);
    return () => {
      window.clearInterval(interval);
    };
  }, [isActive, flushElapsedTime]);

  return { pendingElapsedSecs, flushElapsedTime, resetPendingElapsed };
}
