import { RotateCcw, X } from 'lucide-react';
import type { GameKind } from '../../api/types';

interface RestartConfirmDialogProps {
  open: boolean;
  gameKind: GameKind | null;
  isBusy: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

/**
 * Confirmation dialog before restarting a Game that already has progress.
 */
export function RestartConfirmDialog({
  open,
  gameKind,
  isBusy,
  onConfirm,
  onClose,
}: RestartConfirmDialogProps) {
  if (!open || !gameKind) {
    return null;
  }

  const isStandard = gameKind.type === 'Standard';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Restart Puzzle"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-sm rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">Restart Puzzle?</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-2 text-[12px] leading-relaxed text-[var(--ink-secondary)]">
          This resets all entered digits, Notes, Mistakes, Hints, and Solve Time back to the
          initial Givens.
        </p>

        {isStandard ? (
          <p className="mt-2.5 rounded-lg bg-[var(--cell-mistake-bg)] px-3 py-2 text-[12px] text-[var(--ink-mistake)]">
            Restarting an in-progress Standard Game counts the current attempt as abandoned and resets
            your Win Streak.
          </p>
        ) : null}

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
          >
            Keep Playing
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--ink-mistake)] px-3.5 py-1.5 text-[12px] font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Restart
          </button>
        </div>
      </div>
    </div>
  );
}
