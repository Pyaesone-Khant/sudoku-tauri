import { DIFFICULTIES, type Difficulty } from '../../api/types';
import { ModalHeader, ModalShell } from '../ui/ModalShell';

interface NewGameDialogProps {
  open: boolean;
  hasInProgressStandard: boolean;
  isBusy: boolean;
  onSelectDifficulty: (difficulty: Difficulty) => void;
  onClose: () => void;
}

const DIFFICULTY_DESCRIPTIONS: Record<Difficulty, string> = {
  Easy: 'Scanning & singles · Target 5 min',
  Medium: 'Locked candidates & pairs · Target 10 min',
  Hard: 'Triples & X-Wing · Target 18 min',
  Expert: 'XY-Wing, Swordfish & chains · Target 30 min',
};

/**
 * Modal dialog to start a new Standard Game with explicit abandonment warning when needed.
 */
export function NewGameDialog({
  open,
  hasInProgressStandard,
  isBusy,
  onSelectDifficulty,
  onClose,
}: NewGameDialogProps) {
  return (
    <ModalShell open={open} ariaLabel="New Standard Game" maxWidthClass="max-w-sm">
      <ModalHeader title="New Standard Game" onClose={onClose} />

      {hasInProgressStandard ? (
        <p className="mt-2.5 rounded-xl bg-[var(--cell-mistake-bg)] px-3 py-2 text-[12px] text-[var(--ink-mistake)]">
          Starting a new Standard Game will abandon your current in-progress Standard Game and
          reset your Win Streak. Your Daily Challenge slot stays untouched.
        </p>
      ) : (
        <p className="mt-1.5 text-[12px] text-[var(--ink-secondary)]">
          Choose a Difficulty graded by human solving technique.
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2">
        {DIFFICULTIES.map((difficulty) => (
          <button
            key={difficulty}
            type="button"
            disabled={isBusy}
            onClick={() => onSelectDifficulty(difficulty)}
            className="flex items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-2.5 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/45 disabled:opacity-45"
          >
            <div>
              <div className="text-[13px] font-semibold text-[var(--ink-primary)]">
                {difficulty}
              </div>
              <div className="text-[11px] text-[var(--ink-secondary)]">
                {DIFFICULTY_DESCRIPTIONS[difficulty]}
              </div>
            </div>
            <span className="rounded-lg bg-[var(--cta-tonal-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--cta-tonal-ink)]">
              Start
            </span>
          </button>
        ))}
      </div>
    </ModalShell>
  );
}
