import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';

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

  if (!open) {
    return null;
  }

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
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Import Puzzle"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
    >
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 shadow-xl"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">Import Puzzle</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1.5 text-[12px] text-[var(--ink-secondary)]">
          Paste 81 cells using <code className="font-mono">1–9</code> for Givens and{' '}
          <code className="font-mono">0</code> or <code className="font-mono">.</code> for blanks
          (spaces and line breaks are ignored). Imported Puzzles are excluded from Win Streak and
          Difficulty personal bests.
        </p>

        {hasInProgressStandard ? (
          <p className="mt-2.5 rounded-lg bg-[var(--cell-mistake-bg)] px-3 py-2 text-[12px] text-[var(--ink-mistake)]">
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
            placeholder="530070000600195000098000060..."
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

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-canvas)] px-3.5 py-1.5 text-[12px] font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isBusy || tokenCount === 0}
            className="rounded-lg bg-[var(--cta-primary-bg)] px-4 py-1.5 text-[12px] font-medium text-[var(--cta-primary-ink)] transition-colors hover:bg-[var(--cta-primary-hover)] disabled:opacity-50"
          >
            Validate &amp; Play
          </button>
        </div>
      </form>
    </div>
  );
}
