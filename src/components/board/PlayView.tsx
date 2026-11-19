import { useState } from 'react';
import { Calendar, Check, Copy, FileInput, Pause, Play, Plus, RotateCcw } from 'lucide-react';
import {
  DIFFICULTIES,
  formatDisplayDate,
  formatIsoDate,
  formatSolveTime,
  type Difficulty,
} from '../../api/types';
import { useGame } from '../../context/GameProvider';
import { useKeyboardControls } from '../../hooks/useKeyboardControls';
import { ControlBar } from './ControlBar';
import { HintBanner } from './HintBanner';
import { NumberPad } from './NumberPad';
import { SudokuBoard } from './SudokuBoard';
import { VictorySummary } from './VictorySummary';

/**
 * Primary solving workspace pairing the 9x9 Sudoku board with a 4-zone hierarchical control column.
 */
export function PlayView() {
  const { state, actions, meta } = useGame();
  const { appState, game, displaySolveTimeSecs } = state;
  const [copiedPuzzle, setCopiedPuzzle] = useState(false);

  useKeyboardControls(state.activeTab === 'play' && state.activeModal === null);

  if (meta.isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center text-[13px] text-[var(--ink-secondary)]">
        Loading…
      </div>
    );
  }

  // Empty welcome state before the player starts their first Game.
  if (!game) {
    const todayIso = appState ? formatIsoDate(appState.today) : null;
    return (
      <section className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 py-8 text-center">
        <h1 className="text-[24px] font-semibold tracking-tight text-[var(--ink-primary)]">
          Start a Puzzle
        </h1>
        <p className="mt-1.5 text-[13px] text-[var(--ink-secondary)]">
          Every Puzzle has a unique solution graded by human solving technique.
        </p>

        <div className="mt-6 grid w-full grid-cols-2 gap-2.5">
          {DIFFICULTIES.map((difficulty: Difficulty) => (
            <button
              key={difficulty}
              type="button"
              disabled={meta.isBusy}
              onClick={() => void actions.startStandardGame(difficulty)}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-4 py-3 text-left transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/40 disabled:opacity-50"
            >
              <div className="text-[14px] font-semibold text-[var(--ink-primary)]">
                {difficulty}
              </div>
              <div className="mt-0.5 text-[11px] text-[var(--ink-secondary)]">Standard Game</div>
            </button>
          ))}
        </div>

        <div className="mt-4 flex w-full flex-col gap-2">
          {todayIso ? (
            <button
              type="button"
              disabled={meta.isBusy}
              onClick={() => void actions.openDailyChallenge(todayIso)}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--cta-primary-bg)] px-4 py-2.5 text-[13px] font-medium text-[var(--cta-primary-ink)] transition-colors hover:bg-[var(--cta-primary-hover)] disabled:opacity-50"
            >
              <Calendar className="h-4 w-4" />
              Play Today&apos;s Daily Challenge
            </button>
          ) : null}

          <button
            type="button"
            disabled={meta.isBusy}
            onClick={() => actions.openModal('import')}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-4 py-2 text-[12px] font-medium text-[var(--ink-primary)] transition-colors hover:bg-[var(--surface-subtle)] disabled:opacity-50"
          >
            <FileInput className="h-3.5 w-3.5" />
            Import 81-Char Puzzle
          </button>
        </div>
      </section>
    );
  }

  const hasBothSlots = Boolean(
    appState?.has_in_progress_standard && appState?.in_progress_daily_date,
  );
  const modeLabel =
    game.kind.type === 'Daily'
      ? `Daily · ${formatDisplayDate(game.kind.date)}`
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
    <section className="relative flex w-full flex-1 items-center justify-center px-6 py-6">
      {game.active_hint ? (
        <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-6">
          <div className="pointer-events-auto w-full max-w-[732px]">
            <HintBanner />
          </div>
        </div>
      ) : null}

      <div className="flex items-center justify-center gap-7">
        <SudokuBoard />

        <aside className="flex w-[252px] shrink-0 flex-col gap-3.5">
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
              <div className="mt-0.5 text-[10px] font-medium text-[var(--ink-secondary)]">
                Score
              </div>
            </div>
          </div>

          {/* Zone 2: Two-tier solving tools */}
          <ControlBar />

          {/* Zone 3: Hero tactile keycap Number Pad */}
          <NumberPad />

          {/* Zone 4: Calm session footer */}
          <div className="flex items-center gap-2 pt-0.5">
            <button
              type="button"
              onClick={() => actions.openModal('newGame')}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[var(--cta-tonal-bg)] py-2 text-[12px] font-medium text-[var(--cta-tonal-ink)] transition-colors hover:bg-[var(--cta-tonal-hover)]"
            >
              <Plus className="h-3.5 w-3.5" />
              New Game
            </button>

            <button
              type="button"
              disabled={meta.isBusy}
              onClick={() => actions.openModal('import')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-hairline)] bg-transparent px-3 py-2 text-[12px] font-medium text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-40"
            >
              <FileInput className="h-3.5 w-3.5" />
              Import
            </button>
          </div>
        </aside>
      </div>

      <VictorySummary
        game={game}
        onNewStandardGame={() => actions.openModal('newGame')}
        onOpenDailyCalendar={() => actions.setActiveTab('daily')}
      />
    </section>
  );
}
