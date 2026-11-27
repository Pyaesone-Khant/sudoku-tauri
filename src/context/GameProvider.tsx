import {
  createContext,
  startTransition,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { tauriSudokuClient, type SudokuClient } from '../api/sudokuClient';
import {
  formatIsoDate,
  type ActiveSlot,
  type AppStateSnapshot,
  type CellSnapshot,
  type DailyCalendarMonth,
  type Difficulty,
  type GameSnapshot,
  type MenuActionId,
  type StatsSummary,
} from '../api/types';
import { playSoundCue } from '../audio/soundEngine';
import { useBoardSelection } from '../hooks/useBoardSelection';
import { useSolveTimer } from '../hooks/useSolveTimer';
import { detectCelebration, EMPTY_CELL_SET, hasGameProgress } from './celebrationDetector';
import { usePreferences } from './PreferencesProvider';

/** Top-level navigation tabs for the desktop shell. */
export type AppTab = 'play' | 'daily' | 'stats';

/** Global modal identifier coordinated across menus, shortcuts, and buttons. */
export type ActiveModal = 'newGame' | 'import' | 'shortcuts' | 'restartConfirm';

/** Read-only state slice exposed by `GameProvider`. */
export interface GameStateSlice {
  appState: AppStateSnapshot | null;
  game: GameSnapshot | null;
  selectedCell: number | null;
  selectedCells: number[];
  notesMode: boolean;
  displaySolveTimeSecs: number;
  activeTab: AppTab;
  activeModal: ActiveModal | null;
  errorMessage: string | null;
  /** Digit (`1..=9`) that just reached all 9 placements, for NumberPad micro-confetti. */
  celebratingDigit: number | null;
  /** Board cell indices currently playing a completion shimmer (digit or row/col/box). */
  celebratingCells: ReadonlySet<number>;
}

/** Mutating actions exposed by `GameProvider`. */
export interface GameActionsSlice {
  setActiveTab: (tab: AppTab) => void;
  openModal: (modal: ActiveModal) => void;
  closeModal: () => void;
  selectCell: (index: number | null) => void;
  toggleSelectCell: (index: number) => void;
  setSelectedCells: (indices: number[]) => void;
  toggleNotesMode: () => void;
  autoFillNotes: () => Promise<void>;
  startStandardGame: (difficulty: Difficulty) => Promise<void>;
  importPuzzle: (raw: string) => Promise<string | null>;
  requestRestart: () => void;
  restartGame: () => Promise<void>;
  openDailyChallenge: (isoDate: string) => Promise<void>;
  switchActiveSlot: (slot: ActiveSlot) => Promise<void>;
  enterDigit: (digit: number, forceNote?: boolean) => Promise<void>;
  eraseSelected: () => Promise<void>;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  requestHint: () => Promise<void>;
  applyHint: () => Promise<void>;
  dismissHint: () => Promise<void>;
  pauseGame: () => Promise<void>;
  resumeGame: () => Promise<void>;
  loadDailyCalendar: (year: number, month: number) => Promise<DailyCalendarMonth>;
  loadStats: () => Promise<StatsSummary>;
  clearError: () => void;
}

/** Auxiliary metadata exposed by `GameProvider`. */
export interface GameMetaSlice {
  isLoading: boolean;
  isBusy: boolean;
}

/** Compound context value following state / actions / meta separation. */
export interface GameContextValue {
  state: GameStateSlice;
  actions: GameActionsSlice;
  meta: GameMetaSlice;
}

/**
 * Returns `true` when a cell cannot be edited or erased:
 * - Puzzle Givens are always locked.
 * - Correctly solved cells are locked while Mistake Alerts are enabled so accidental
 *   keystrokes on completed cells cannot record a permanent Mistake. When Mistake Alerts
 *   are disabled, non-Given cells stay editable so correctness is never leaked.
 */
export function isCellLocked(cell: CellSnapshot, showMistakeAlerts: boolean): boolean {
  if (cell.is_given) {
    return true;
  }
  return showMistakeAlerts && cell.value !== null && !cell.is_mistake;
}

const GameContext = createContext<GameContextValue | null>(null);

interface GameProviderProps {
  client?: SudokuClient;
  children: ReactNode;
}

/**
 * Decouples UI views from Tauri IPC while coordinating authoritative Rust snapshots,
 * Solve Time ticking, celebration cues, native menu events, and modal state.
 */
export function GameProvider({ client = tauriSudokuClient, children }: GameProviderProps) {
  const { muted, showMistakeAlerts } = usePreferences();
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const showMistakeAlertsRef = useRef(showMistakeAlerts);
  showMistakeAlertsRef.current = showMistakeAlerts;

  const [appState, setAppState] = useState<AppStateSnapshot | null>(null);
  const [notesMode, setNotesMode] = useState(false);
  const [activeTab, setActiveTabState] = useState<AppTab>('play');
  const [activeModal, setActiveModal] = useState<ActiveModal | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [celebratingDigit, setCelebratingDigit] = useState<number | null>(null);
  const [celebratingCells, setCelebratingCells] = useState<ReadonlySet<number>>(EMPTY_CELL_SET);

  const { selectedCells, selectedCell, selectCell, toggleSelectCell, setSelectedCells } =
    useBoardSelection();

  const game = appState?.current_game ?? null;
  const isActivelyPlaying =
    activeTab === 'play' && activeModal === null && game?.status === 'Active';

  const { pendingElapsedSecs, flushElapsedTime, resetPendingElapsed } = useSolveTimer(
    isActivelyPlaying,
    client,
    setAppState,
  );

  const prevGameRef = useRef<GameSnapshot | null>(null);
  const celebrateTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (celebrateTimerRef.current !== null) {
        window.clearTimeout(celebrateTimerRef.current);
      }
    };
  }, []);

  const applySnapshot = useCallback(
    (snapshot: AppStateSnapshot) => {
      const prevGame = prevGameRef.current;
      const nextGame = snapshot.current_game;
      prevGameRef.current = nextGame;

      setAppState(snapshot);
      resetPendingElapsed();

      const { digit: newlyCompletedDigit, cells: newlyCompletedCells } = detectCelebration(
        prevGame,
        nextGame,
      );

      if (newlyCompletedDigit !== null || newlyCompletedCells.size > 0) {
        setCelebratingDigit(newlyCompletedDigit);
        setCelebratingCells(newlyCompletedCells);
        if (celebrateTimerRef.current !== null) {
          window.clearTimeout(celebrateTimerRef.current);
        }
        celebrateTimerRef.current = window.setTimeout(() => {
          setCelebratingDigit(null);
          setCelebratingCells(EMPTY_CELL_SET);
          celebrateTimerRef.current = null;
        }, 900);
      }

      if (snapshot.last_move_outcome === 'Completed') {
        playSoundCue('victory', mutedRef.current);
      } else if (newlyCompletedDigit !== null) {
        playSoundCue('digitComplete', mutedRef.current);
      } else if (snapshot.last_move_outcome === 'Mistake') {
        playSoundCue(showMistakeAlertsRef.current ? 'mistake' : 'place', mutedRef.current);
      } else if (snapshot.last_move_outcome === 'Correct') {
        playSoundCue('place', mutedRef.current);
      }
    },
    [resetPendingElapsed],
  );

  const runMutation = useCallback(
    async (
      task: () => Promise<AppStateSnapshot>,
      options?: { transition?: boolean; onSuccess?: () => void },
    ) => {
      setIsBusy(true);
      setErrorMessage(null);
      try {
        await flushElapsedTime();
        const snapshot = await task();
        const commit = () => {
          applySnapshot(snapshot);
          options?.onSuccess?.();
        };
        if (options?.transition) {
          startTransition(commit);
        } else {
          commit();
        }
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : String(err));
      } finally {
        setIsBusy(false);
      }
    },
    [applySnapshot, flushElapsedTime],
  );

  const setActiveTab = useCallback(
    (tab: AppTab) => {
      if (tab !== 'play' && game?.status === 'Active') {
        void runMutation(() => client.pauseGame());
      }
      startTransition(() => {
        setActiveTabState(tab);
      });
    },
    [client, game?.status, runMutation],
  );

  const openModal = useCallback((modal: ActiveModal) => {
    setActiveModal(modal);
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
  }, []);

  const resetForFreshGame = useCallback(() => {
    selectCell(null);
    setNotesMode(false);
    setActiveTabState('play');
  }, [selectCell]);

  const startStandardGame = useCallback(
    async (difficulty: Difficulty) => {
      setActiveModal(null);
      await runMutation(() => client.startStandardGame(difficulty));
      resetForFreshGame();
    },
    [client, resetForFreshGame, runMutation],
  );

  const importPuzzle = useCallback(
    async (raw: string): Promise<string | null> => {
      setIsBusy(true);
      setErrorMessage(null);
      try {
        await flushElapsedTime();
        const snapshot = await client.importPuzzle(raw);
        applySnapshot(snapshot);
        setActiveModal(null);
        resetForFreshGame();
        return null;
      } catch (err) {
        return err instanceof Error ? err.message : String(err);
      } finally {
        setIsBusy(false);
      }
    },
    [applySnapshot, client, flushElapsedTime, resetForFreshGame],
  );

  const restartGame = useCallback(async () => {
    setActiveModal(null);
    await runMutation(() => client.restartGame());
    resetForFreshGame();
  }, [client, resetForFreshGame, runMutation]);

  const requestRestart = useCallback(() => {
    if (!game || (game.status !== 'Active' && game.status !== 'Paused')) {
      return;
    }
    if (hasGameProgress(game)) {
      setActiveModal('restartConfirm');
    } else {
      void restartGame();
    }
  }, [game, restartGame]);

  const openDailyChallenge = useCallback(
    async (isoDate: string) => {
      setActiveModal(null);
      await runMutation(() => client.openDailyChallenge(isoDate));
      resetForFreshGame();
    },
    [client, resetForFreshGame, runMutation],
  );

  const switchActiveSlot = useCallback(
    async (slot: ActiveSlot) => {
      await runMutation(() => client.switchActiveSlot(slot));
      selectCell(null);
      setActiveTabState('play');
    },
    [client, runMutation, selectCell],
  );

  const enterDigit = useCallback(
    async (digit: number, forceNote = false) => {
      if (!game || game.status !== 'Active') {
        return;
      }
      if (selectedCells.length > 1) {
        const hasEditableEmpty = selectedCells.some((idx) => {
          const cell = game.cells[idx];
          return cell && !cell.is_given && cell.value === null;
        });
        if (!hasEditableEmpty) {
          return;
        }
        playSoundCue('note', mutedRef.current);
        await runMutation(() => client.toggleNotesBatch(selectedCells, digit));
        return;
      }
      if (selectedCell === null) {
        return;
      }
      const target = game.cells[selectedCell];
      if (!target || isCellLocked(target, showMistakeAlerts)) {
        return;
      }
      if (forceNote || notesMode) {
        if (target.value !== null) {
          return;
        }
        playSoundCue('note', mutedRef.current);
        await runMutation(() => client.toggleNote(selectedCell, digit));
      } else {
        await runMutation(() => client.placeDigit(selectedCell, digit));
      }
    },
    [client, game, notesMode, runMutation, selectedCell, selectedCells, showMistakeAlerts],
  );

  const autoFillNotes = useCallback(async () => {
    if (!game || game.status !== 'Active') {
      return;
    }
    playSoundCue('note', mutedRef.current);
    await runMutation(() => client.autoFillNotes());
  }, [client, game, runMutation]);

  const eraseSelected = useCallback(async () => {
    if (selectedCell === null || !game || game.status !== 'Active') {
      return;
    }
    const target = game.cells[selectedCell];
    if (!target || isCellLocked(target, showMistakeAlerts)) {
      return;
    }
    await runMutation(() => client.eraseCell(selectedCell));
  }, [client, game, runMutation, selectedCell, showMistakeAlerts]);

  const undo = useCallback(async () => {
    if (!game?.can_undo || game.status !== 'Active') {
      return;
    }
    await runMutation(() => client.undo());
  }, [client, game, runMutation]);

  const redo = useCallback(async () => {
    if (!game?.can_redo || game.status !== 'Active') {
      return;
    }
    await runMutation(() => client.redo());
  }, [client, game, runMutation]);

  const requestHint = useCallback(async () => {
    if (!game || game.status !== 'Active') {
      return;
    }
    let hintedCell: number | null = null;
    await runMutation(
      async () => {
        const response = await client.requestHint();
        hintedCell = response.hint.cell;
        return response.state;
      },
      {
        transition: true,
        onSuccess: () => {
          if (hintedCell !== null) {
            selectCell(hintedCell);
          }
          playSoundCue('hint', mutedRef.current);
        },
      },
    );
  }, [client, game, runMutation, selectCell]);

  const applyHint = useCallback(async () => {
    if (!game?.active_hint || game.status !== 'Active') {
      return;
    }
    await runMutation(() => client.applyHint());
  }, [client, game, runMutation]);

  const dismissHint = useCallback(async () => {
    if (!game?.active_hint) {
      return;
    }
    await runMutation(() => client.dismissHint(), { transition: true });
  }, [client, game, runMutation]);

  const pauseGame = useCallback(async () => {
    if (!game || game.status !== 'Active') {
      return;
    }
    await runMutation(() => client.pauseGame());
  }, [client, game, runMutation]);

  const resumeGame = useCallback(async () => {
    if (!game || game.status !== 'Paused') {
      return;
    }
    await runMutation(() => client.resumeGame());
  }, [client, game, runMutation]);

  const loadDailyCalendar = useCallback(
    (year: number, month: number) => client.getDailyCalendar(year, month),
    [client],
  );

  const loadStats = useCallback(() => client.getStats(), [client]);

  const toggleNotesMode = useCallback(() => {
    setNotesMode((prev) => !prev);
  }, []);

  const clearError = useCallback(() => {
    setErrorMessage(null);
  }, []);

  const handleMenuAction = useCallback(
    (action: MenuActionId) => {
      switch (action) {
        case 'menu_new_game':
          setActiveModal('newGame');
          break;
        case 'menu_import_puzzle':
          setActiveModal('import');
          break;
        case 'menu_restart_puzzle':
          requestRestart();
          break;
        case 'menu_open_today_daily':
          if (appState) {
            void openDailyChallenge(formatIsoDate(appState.today));
          }
          break;
        case 'menu_toggle_pause':
          if (game?.status === 'Active') {
            void pauseGame();
          } else if (game?.status === 'Paused') {
            void resumeGame();
          }
          break;
        case 'menu_undo':
          void undo();
          break;
        case 'menu_redo':
          void redo();
          break;
        case 'menu_hint':
          void requestHint();
          break;
        case 'menu_toggle_notes':
          toggleNotesMode();
          break;
        case 'menu_auto_fill_notes':
          void autoFillNotes();
          break;
        case 'menu_tab_play':
          setActiveTab('play');
          break;
        case 'menu_tab_daily':
          setActiveTab('daily');
          break;
        case 'menu_tab_stats':
          setActiveTab('stats');
          break;
        case 'menu_show_shortcuts':
          setActiveModal('shortcuts');
          break;
      }
    },
    [
      appState,
      autoFillNotes,
      game?.status,
      openDailyChallenge,
      pauseGame,
      redo,
      requestHint,
      requestRestart,
      resumeGame,
      setActiveTab,
      toggleNotesMode,
      undo,
    ],
  );

  const menuActionRef = useRef(handleMenuAction);
  menuActionRef.current = handleMenuAction;

  // Initial load, auto-pause event subscription, and native menu event subscription.
  useEffect(() => {
    let active = true;
    let unlistenPause: (() => void) | undefined;
    let unlistenMenu: (() => void) | undefined;

    async function init() {
      try {
        const snapshot = await client.getAppState();
        if (active) {
          prevGameRef.current = snapshot.current_game;
          setAppState(snapshot);
          setIsLoading(false);
        }
      } catch (err) {
        if (active) {
          setErrorMessage(err instanceof Error ? err.message : String(err));
          setIsLoading(false);
        }
      }

      try {
        unlistenPause = await client.onAutoPaused((snapshot) => {
          if (active) {
            prevGameRef.current = snapshot.current_game;
            setAppState(snapshot);
            resetPendingElapsed();
          }
        });
      } catch {
        // Non-Tauri test environments may not provide an event bus.
      }

      try {
        if (client.onMenuAction) {
          unlistenMenu = await client.onMenuAction((action) => {
            if (active) {
              menuActionRef.current(action);
            }
          });
        }
      } catch {
        // Non-Tauri test environments may not provide an event bus.
      }
    }

    void init();
    return () => {
      active = false;
      unlistenPause?.();
      unlistenMenu?.();
    };
  }, [client, resetPendingElapsed]);

  // Global ⌘/ shortcut for Keyboard Shortcuts cheat sheet and Escape to close open modals.
  useEffect(() => {
    function handleGlobalKeys(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key === '/') {
        event.preventDefault();
        setActiveModal((prev) => (prev === 'shortcuts' ? null : 'shortcuts'));
        return;
      }
      if (event.key === 'Escape' && activeModal !== null) {
        event.preventDefault();
        setActiveModal(null);
      }
    }
    window.addEventListener('keydown', handleGlobalKeys);
    return () => window.removeEventListener('keydown', handleGlobalKeys);
  }, [activeModal]);

  const displaySolveTimeSecs = (game?.solve_time_secs ?? 0) + pendingElapsedSecs;

  const value = useMemo<GameContextValue>(
    () => ({
      state: {
        appState,
        game,
        selectedCell,
        selectedCells,
        notesMode,
        displaySolveTimeSecs,
        activeTab,
        activeModal,
        errorMessage,
        celebratingDigit,
        celebratingCells,
      },
      actions: {
        setActiveTab,
        openModal,
        closeModal,
        selectCell,
        toggleSelectCell,
        setSelectedCells,
        toggleNotesMode,
        autoFillNotes,
        startStandardGame,
        importPuzzle,
        requestRestart,
        restartGame,
        openDailyChallenge,
        switchActiveSlot,
        enterDigit,
        eraseSelected,
        undo,
        redo,
        requestHint,
        applyHint,
        dismissHint,
        pauseGame,
        resumeGame,
        loadDailyCalendar,
        loadStats,
        clearError,
      },
      meta: {
        isLoading,
        isBusy,
      },
    }),
    [
      activeModal,
      activeTab,
      appState,
      applyHint,
      autoFillNotes,
      celebratingCells,
      celebratingDigit,
      clearError,
      closeModal,
      dismissHint,
      displaySolveTimeSecs,
      enterDigit,
      eraseSelected,
      errorMessage,
      game,
      importPuzzle,
      isBusy,
      isLoading,
      loadDailyCalendar,
      loadStats,
      notesMode,
      openDailyChallenge,
      openModal,
      pauseGame,
      redo,
      requestHint,
      requestRestart,
      restartGame,
      resumeGame,
      selectCell,
      selectedCell,
      selectedCells,
      setActiveTab,
      setSelectedCells,
      startStandardGame,
      switchActiveSlot,
      toggleNotesMode,
      toggleSelectCell,
      undo,
    ],
  );

  return <GameContext value={value}>{children}</GameContext>;
}

/** Reads the compound `{ state, actions, meta }` game context. */
export function useGame(): GameContextValue {
  const ctx = use(GameContext);
  if (!ctx) {
    throw new Error('useGame must be used within GameProvider');
  }
  return ctx;
}
