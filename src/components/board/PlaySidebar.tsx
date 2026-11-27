import { useState } from 'react';
import { Check, Copy, FileInput, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import { formatDisplayDate, formatSolveTime } from '../../api/types';
import { useGame } from '../../context/GameProvider';
import { CTA_GHOST, CTA_TONAL } from '../ui/cta';
import { ControlBar } from './ControlBar';
import { NumberPad } from './NumberPad';

/**
 * 4-zone solving sidebar pairing active game status, metric strip, solving tools,
 * tactile NumberPad, and session footer actions.
 */
export function PlaySidebar() {
  const { state, actions, meta } = useGame();
  const { appState, game, displaySolveTimeSecs } = state;
  const [copiedPuzzle, setCopiedPuzzle] = useState(false);

  if (!game) {
    return null;
  }

  const hasBothSlots = Boolean(
    appState?.has_in_progress_standard && appState?.in_progress_daily_date,
  );
  const modeLabel =
    game.kind.type === 'Daily'
      ? `Daily ${formatDisplayDate(game.kind.date)}`
      : game.kind.type === 'Imported'
        ? 'Imported Puzzle'
        : 'Standard Game';

  const isPaused = game.status === 'Paused';

  const handleCopyPuzzle = async () => {
    try {
      await navigator.clipboard.writeText(game.puzzle_string);
      setCopiedPuzzle(true);
      window.setTimeout(() => setCopiedPuzzle(false), 1800);
    } catch {
      // Clipboard unavailable in restricted contexts.
    }
  };

  return (
    <aside className="flex w-full max-w-[420px] shrink-0 flex-col gap-3.5 min-[680px]:w-[252px] min-[680px]:max-w-none lg:w-[276px]">
      {/* Zone 1: Header + Quiet Utility Icons */}
      <div className="flex min-h-[40px] items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[17px] font-semibold leading-tight tracking-tight text-[var(--ink-primary)]">
            {game.difficulty}
          </div>
          <div className="truncate text-[12px] text-[var(--ink-secondary)]">{modeLabel}</div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={() => void handleCopyPuzzle()}
            title="Copy 81-character Puzzle string"
            aria-label="Copy Puzzle string"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            {copiedPuzzle ? (
              <Check className="h-3.5 w-3.5 text-[var(--ink-success)]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>

          <button
            type="button"
            disabled={meta.isBusy || game.status === 'Completed'}
            onClick={() => actions.requestRestart()}
            title="Restart Puzzle"
            aria-label="Restart"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-35"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            disabled={game.status === 'Completed' || meta.isBusy}
            onClick={() => void (isPaused ? actions.resumeGame() : actions.pauseGame())}
            title="Pause / Resume (P)"
            aria-label={isPaused ? 'Resume' : 'Pause'}
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-35"
          >
            {isPaused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {hasBothSlots ? (
        <button
          type="button"
          onClick={() =>
            void actions.switchActiveSlot(
              appState?.active_slot === 'Standard' ? 'Daily' : 'Standard',
            )
          }
          className="w-full rounded-lg bg-[var(--cta-tonal-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--cta-tonal-ink)] transition-colors hover:bg-[var(--cta-tonal-hover)]"
        >
          {appState?.active_slot === 'Standard'
            ? 'Switch to in-progress Daily'
            : 'Switch to in-progress Standard'}
        </button>
      ) : null}

      {/* Borderless typographic metric strip */}
      <div className="grid grid-cols-3 border-b border-[var(--border-hairline)] pb-3 text-center">
        <div>
          <div className="tabular-nums text-[16px] font-semibold leading-tight text-[var(--ink-primary)]">
            {formatSolveTime(displaySolveTimeSecs)}
          </div>
          <div className="mt-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
            Solve Time
          </div>
        </div>
        <div>
          <div
            className={`tabular-nums text-[16px] font-semibold leading-tight ${
              game.mistakes > 0 ? 'text-[var(--ink-mistake)]' : 'text-[var(--ink-primary)]'
            }`}
          >
            {game.mistakes}
          </div>
          <div className="mt-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
            Mistakes
          </div>
        </div>
        <div>
          <div className="tabular-nums text-[16px] font-semibold leading-tight text-[var(--ink-primary)]">
            {game.score.final_score.toLocaleString()}
          </div>
          <div className="mt-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">Score</div>
        </div>
      </div>

      {/* Zone 2: Two-tier solving tools */}
      <ControlBar />

      {/* Zone 3: Hero tactile keycap Number Pad */}
      <NumberPad />

      {/* Zone 4: Calm session footer (uniform h-10 CTA height) */}
      <div className="flex items-center gap-2 pt-0.5">
        <button
          type="button"
          onClick={() => actions.openModal('newGame')}
          className={`flex-1 ${CTA_TONAL}`}
        >
          <Plus className="h-3.5 w-3.5" />
          New Game
        </button>

        <button
          type="button"
          disabled={meta.isBusy}
          onClick={() => actions.openModal('import')}
          className={CTA_GHOST}
        >
          <FileInput className="h-3.5 w-3.5" />
          Import
        </button>
      </div>
    </aside>
  );
}
