import { useState, type FormEvent } from 'react';
import { CTA_GHOST, CTA_PRIMARY } from '../ui/cta';
import { ModalHeader, ModalShell } from '../ui/ModalShell';

interface ImportPuzzleDialogProps {
  open: boolean;
  hasInProgressStandard: boolean;
  isBusy: boolean;
  onImport: (raw: string) => Promise<string | null>;
  onClose: () => void;
}

/**
 * Modal dialog allowing players to paste an 81-character Puzzle string (`1-9` and `0` or `.`).
 */
export function ImportPuzzleDialog({
  open,
  hasInProgressStandard,
  isBusy,
  onImport,
  onClose,
}: ImportPuzzleDialogProps) {
  const [raw, setRaw] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  const tokenCount = raw.replace(/\s+/g, '').length;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setLocalError(null);
    const err = await onImport(raw);
    if (err) {
      setLocalError(err);
    } else {
      setRaw('');
    }
  };

  return (
    <ModalShell open={open} ariaLabel="Import Puzzle" maxWidthClass="max-w-md">
      <form onSubmit={(e) => void handleSubmit(e)}>
        <ModalHeader title="Import Puzzle" onClose={onClose} />

        <p className="mt-1.5 text-[12px] text-[var(--ink-secondary)]">
          Paste 81 cells using <code className="font-mono">1–9</code> for Givens and{' '}
          <code className="font-mono">0</code> or <code className="font-mono">.</code> for blanks
          (spaces and line breaks are ignored). Imported Puzzles are excluded from Win Streak and
          Difficulty personal bests.
        </p>

        {hasInProgressStandard ? (
          <p className="mt-2.5 rounded-xl bg-[var(--cell-mistake-bg)] px-3 py-2 text-[12px] text-[var(--ink-mistake)]">
            Importing replaces your current in-progress game in the Standard slot.
          </p>
        ) : null}

        <div className="mt-3">
          <textarea
            value={raw}
            onChange={(e) => {
              setRaw(e.target.value);
              setLocalError(null);
            }}
            rows={4}
            autoFocus
            placeholder="530070000600195000098000060800060003400803001700020006060000280000419005000080079"
            aria-label="81-character Puzzle string"
            className="w-full rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)] p-3 font-mono text-[12px] leading-relaxed text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <div className="mt-1 flex items-center justify-between text-[11px] text-[var(--ink-secondary)]">
            <span className="tabular-nums">{tokenCount} / 81 cells</span>
            {localError ? (
              <span role="alert" className="font-medium text-[var(--ink-mistake)]">
                {localError}
              </span>
            ) : null}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <button type="button" onClick={onClose} className={CTA_GHOST}>
            Cancel
          </button>
          <button type="submit" disabled={isBusy || tokenCount === 0} className={CTA_PRIMARY}>
            Validate &amp; Play
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
