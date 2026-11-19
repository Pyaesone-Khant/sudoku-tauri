import { RotateCcw } from 'lucide-react';
import type { GameKind } from '../../api/types';
import { CTA_DANGER, CTA_GHOST } from '../ui/cta';
import { ModalHeader, ModalShell } from '../ui/ModalShell';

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
  if (!gameKind) {
    return null;
  }

  const isStandard = gameKind.type === 'Standard';

  return (
    <ModalShell open={open} ariaLabel="Restart Puzzle" maxWidthClass="max-w-sm">
      <ModalHeader title="Restart Puzzle?" onClose={onClose} />

      <p className="mt-2 text-[12px] leading-relaxed text-[var(--ink-secondary)]">
        This resets all entered digits, Notes, Mistakes, Hints, and Solve Time back to the initial
        Givens.
      </p>

      {isStandard ? (
        <p className="mt-2.5 rounded-xl bg-[var(--cell-mistake-bg)] px-3 py-2 text-[12px] text-[var(--ink-mistake)]">
          Restarting an in-progress Standard Game counts the current attempt as abandoned and resets
          your Win Streak.
        </p>
      ) : null}

      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <button type="button" onClick={onClose} className={CTA_GHOST}>
          Keep Playing
        </button>
        <button type="button" disabled={isBusy} onClick={onConfirm} className={CTA_DANGER}>
          <RotateCcw className="h-3.5 w-3.5" />
          Restart
        </button>
      </div>
    </ModalShell>
  );
}
