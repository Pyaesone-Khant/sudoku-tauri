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

      {state.errorMessage ? (
        <div
          role="alert"
          className="flex items-center justify-between border-b border-[var(--border-hairline)] bg-[var(--cell-mistake-bg)] px-4 py-2 text-[12px] text-[var(--ink-mistake)]"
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
      ) : null}

      <main className="flex flex-1 flex-col overflow-y-auto">
        {state.activeTab === 'play' ? (
          <PlayView />
        ) : state.activeTab === 'daily' ? (
          <DailyCalendarView />
        ) : (
          <StatsView />
        )}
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
