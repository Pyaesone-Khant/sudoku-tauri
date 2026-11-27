import { Eraser, Lightbulb, Pencil, Redo2, Sparkles, Undo2 } from 'lucide-react';
import { isCellLocked, useGame } from '../../context/GameProvider';
import { usePreferences } from '../../context/PreferencesProvider';

/**
 * Two-tier solving tools:
 * 1) Quiet ghost edit strip (`Undo`, `Redo`, `Erase`, `Auto-Notes`)
 * 2) Prominent solving-aid pills (`Notes` toggle, `Hint`)
 */
export function ControlBar() {
  const { state, actions, meta } = useGame();
  const { showMistakeAlerts } = usePreferences();
  const { game, notesMode, selectedCell } = state;

  if (!game) {
    return null;
  }

  const isActive = game.status === 'Active';
  const disabledMove = !isActive || meta.isBusy;
  const selectedTarget = selectedCell !== null ? game.cells[selectedCell] : undefined;
  const isEraseDisabled =
    disabledMove || !selectedTarget || isCellLocked(selectedTarget, showMistakeAlerts);

  const ghostBtn =
    'flex items-center justify-center gap-1 rounded-lg py-1.5 text-[11px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-control)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-35';

  return (
    <div className="flex flex-col gap-2">
      {/* Row 1: Quiet edit tools without heavy borders */}
      <div className="grid grid-cols-4 gap-1 rounded-xl bg-[var(--surface-subtle)]/75 p-1">
        <button
          type="button"
          disabled={disabledMove || !game.can_undo}
          onClick={() => void actions.undo()}
          title="Undo (⌘Z)"
          className={ghostBtn}
        >
          <Undo2 className="h-3.5 w-3.5" />
          Undo
        </button>

        <button
          type="button"
          disabled={disabledMove || !game.can_redo}
          onClick={() => void actions.redo()}
          title="Redo (⌘⇧Z)"
          className={ghostBtn}
        >
          <Redo2 className="h-3.5 w-3.5" />
          Redo
        </button>

        <button
          type="button"
          disabled={isEraseDisabled}
          onClick={() => void actions.eraseSelected()}
          title="Erase (⌫)"
          className={ghostBtn}
        >
          <Eraser className="h-3.5 w-3.5" />
          Erase
        </button>

        <button
          type="button"
          disabled={disabledMove}
          onClick={() => void actions.autoFillNotes()}
          title="Auto-Fill Notes (⇧N)"
          aria-label="Auto-Notes"
          className={ghostBtn}
        >
          <Sparkles className="h-3.5 w-3.5" />
          Auto
        </button>
      </div>

      {/* Row 2: Prominent 2-up solving-power pills (matching uniform h-10 CTA height) */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={!isActive}
          aria-pressed={notesMode}
          onClick={actions.toggleNotesMode}
          title="Toggle Notes (N)"
          className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
            notesMode
              ? 'border-[var(--accent)] bg-[var(--cta-tonal-bg)] text-[var(--cta-tonal-ink)]'
              : 'border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]'
          }`}
        >
          <Pencil className="h-3.5 w-3.5" />
          Notes {notesMode ? 'On' : ''}
        </button>

        <button
          type="button"
          disabled={disabledMove}
          onClick={() => void actions.requestHint()}
          title="Smart Hint (H)"
          className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-[var(--hint-pill-bg)] text-[13px] font-medium text-[var(--hint-pill-ink)] transition-colors hover:bg-[var(--hint-pill-hover)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Lightbulb className="h-3.5 w-3.5" />
          Hint
        </button>
      </div>
    </div>
  );
}
