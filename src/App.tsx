import { ViewTransition } from 'react';
import type { SudokuClient } from './api/sudokuClient';
import { ImportPuzzleDialog } from './components/board/ImportPuzzleDialog';
import { NewGameDialog } from './components/board/NewGameDialog';
import { PlayView } from './components/board/PlayView';
import { RestartConfirmDialog } from './components/board/RestartConfirmDialog';
import { DailyCalendarView } from './components/daily/DailyCalendarView';
import { ShortcutsDialog } from './components/layout/ShortcutsDialog';
import { TitleBar } from './components/layout/TitleBar';
import { StatsView } from './components/stats/StatsView';
import { GameProvider, useGame } from './context/GameProvider';
import { PreferencesProvider } from './context/PreferencesProvider';

function AppShell() {
  const { state, actions, meta } = useGame();

  return (
    <div className="flex h-full flex-col bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <TitleBar />

      <main className="relative flex flex-1 flex-col overflow-y-auto">
        {state.errorMessage ? (
          <ViewTransition enter="vt-banner-in" exit="vt-banner-out" default="none">
            <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-4 sm:px-6">
              <div
                role="alert"
                className="pointer-events-auto flex w-full max-w-[740px] items-center justify-between rounded-xl border border-[var(--border-hairline)] bg-[var(--cell-mistake-bg)] px-4 py-2 text-[12px] text-[var(--ink-mistake)] shadow-md lg:max-w-[900px]"
              >
                <span>{state.errorMessage}</span>
                <button
                  type="button"
                  onClick={actions.clearError}
                  className="font-medium underline hover:opacity-80"
                >
                  Dismiss
                </button>
              </div>
            </div>
          </ViewTransition>
        ) : null}

        <ViewTransition
          key={state.activeTab}
          enter="vt-fade-in"
          exit="vt-fade-out"
          default="none"
        >
          {state.activeTab === 'play' ? (
            <PlayView />
          ) : state.activeTab === 'daily' ? (
            <DailyCalendarView />
          ) : (
            <StatsView />
          )}
        </ViewTransition>
      </main>

      <NewGameDialog
        open={state.activeModal === 'newGame'}
        hasInProgressStandard={Boolean(state.appState?.has_in_progress_standard)}
        isBusy={meta.isBusy}
        onSelectDifficulty={(d) => void actions.startStandardGame(d)}
        onClose={actions.closeModal}
      />

      <ImportPuzzleDialog
        open={state.activeModal === 'import'}
        hasInProgressStandard={Boolean(state.appState?.has_in_progress_standard)}
        isBusy={meta.isBusy}
        onImport={actions.importPuzzle}
        onClose={actions.closeModal}
      />

      <RestartConfirmDialog
        open={state.activeModal === 'restartConfirm'}
        gameKind={state.game?.kind ?? null}
        isBusy={meta.isBusy}
        onConfirm={() => void actions.restartGame()}
        onClose={actions.closeModal}
      />

      <ShortcutsDialog
        open={state.activeModal === 'shortcuts'}
        onClose={actions.closeModal}
      />
    </div>
  );
}

interface AppProps {
  /** Optional injected IPC client for isolated component tests. */
  client?: SudokuClient;
}

/**
 * Root Sudoku desktop application wrapping appearance preferences and game state.
 */
export function App({ client }: AppProps) {
  return (
    <PreferencesProvider>
      <GameProvider client={client}>
        <AppShell />
      </GameProvider>
    </PreferencesProvider>
  );
}
