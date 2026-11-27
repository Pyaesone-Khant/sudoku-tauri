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

const GameContext = createContext<GameContextValue | null>(null);

const EMPTY_CELL_SET: ReadonlySet<number> = new Set();

function isUnitComplete(cells: readonly CellSnapshot[], indices: readonly number[]): boolean {
  return indices.every((idx) => {
    const cell = cells[idx];
    return cell !== undefined && cell.value !== null && !cell.is_mistake;
  });
}

function buildAllUnits(): number[][] {
  const units: number[][] = [];
  for (let r = 0; r < 9; r += 1) {
    units.push(Array.from({ length: 9 }, (_, c) => r * 9 + c));
  }
  for (let c = 0; c < 9; c += 1) {
    units.push(Array.from({ length: 9 }, (_, r) => r * 9 + c));
  }
  for (let b = 0; b < 9; b += 1) {
    const br = Math.floor(b / 3) * 3;
    const bc = (b % 3) * 3;
    const box: number[] = [];
    for (let dr = 0; dr < 3; dr += 1) {
      for (let dc = 0; dc < 3; dc += 1) {
        box.push((br + dr) * 9 + (bc + dc));
      }
    }
    units.push(box);
  }
  return units;
}

const ALL_UNITS = buildAllUnits();

function detectCelebration(
  prevGame: GameSnapshot | null,
  nextGame: GameSnapshot | null,
): { digit: number | null; cells: ReadonlySet<number> } {
  if (!prevGame || !nextGame || prevGame.id !== nextGame.id) {
    return { digit: null, cells: EMPTY_CELL_SET };
  }

  let completedDigit: number | null = null;
  for (let i = 0; i < 9; i += 1) {
    const before = prevGame.correct_digit_counts[i] ?? 0;
    const after = nextGame.correct_digit_counts[i] ?? 0;
    if (before < 9 && after === 9) {
      completedDigit = i + 1;
      break;
    }
  }

  const celebrating = new Set<number>();
  if (completedDigit !== null) {
    for (const cell of nextGame.cells) {
      if (cell.value === completedDigit && !cell.is_mistake) {
        celebrating.add(cell.index);
      }
    }
  }

  for (const unit of ALL_UNITS) {
    if (!isUnitComplete(prevGame.cells, unit) && isUnitComplete(nextGame.cells, unit)) {
      for (const idx of unit) {
        celebrating.add(idx);
      }
    }
  }

  return {
    digit: completedDigit,
    cells: celebrating.size > 0 ? celebrating : EMPTY_CELL_SET,
  };
}

function hasGameProgress(game: GameSnapshot): boolean {
  if (game.mistakes > 0 || game.hints_used > 0 || game.solve_time_secs > 0) {
    return true;
  }
  return game.cells.some((c) => !c.is_given && (c.value !== null || c.notes.length > 0));
}

interface GameProviderProps {
  client?: SudokuClient;
  children: ReactNode;
}

/**
 * Decouples UI views from Tauri IPC while maintaining authoritative Rust snapshots,
 * active Solve Time ticking, celebration cues, native menu events, and modal state.
 */
export function GameProvider({ client = tauriSudokuClient, children }: GameProviderProps) {
  const { muted, showMistakeAlerts } = usePreferences();
  const mutedRef = useRef(muted);
  mutedRef.current = muted;
  const showMistakeAlertsRef = useRef(showMistakeAlerts);
  showMistakeAlertsRef.current = showMistakeAlerts;

  const [appState, setAppState] = useState<AppStateSnapshot | null>(null);
  const [selectedCells, setSelectedCellsState] = useState<number[]>([]);
  const selectedCell =
    selectedCells.length > 0 ? (selectedCells[selectedCells.length - 1] ?? null) : null;
  const [notesMode, setNotesMode] = useState(false);
  const [activeTab, setActiveTabState] = useState<AppTab>('play');
  const [activeModal, setActiveModal] = useState<ActiveModal | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [pendingElapsedSecs, setPendingElapsedSecs] = useState(0);
  const [celebratingDigit, setCelebratingDigit] = useState<number | null>(null);
  const [celebratingCells, setCelebratingCells] = useState<ReadonlySet<number>>(EMPTY_CELL_SET);

  const pendingElapsedRef = useRef(0);
  pendingElapsedRef.current = pendingElapsedSecs;
  const prevGameRef = useRef<GameSnapshot | null>(null);
  const celebrateTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (celebrateTimerRef.current !== null) {
        window.clearTimeout(celebrateTimerRef.current);
      }
    };
  }, []);

  const applySnapshot = useCallback((snapshot: AppStateSnapshot) => {
    const prevGame = prevGameRef.current;
    const nextGame = snapshot.current_game;
    prevGameRef.current = nextGame;

    setAppState(snapshot);
    setPendingElapsedSecs(0);
    pendingElapsedRef.current = 0;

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
  }, []);

  const flushElapsedTime = useCallback(async () => {
    const delta = pendingElapsedRef.current;
    if (delta <= 0) {
      return;
    }
    pendingElapsedRef.current = 0;
    setPendingElapsedSecs(0);
    try {
      const updated = await client.syncSolveTime(delta);
      setAppState(updated);
    } catch {
      // Ignore transient timer sync failures if game paused concurrently.
    }
  }, [client]);

  const game = appState?.current_game ?? null;
  const isActivelyPlaying =
    activeTab === 'play' && activeModal === null && game?.status === 'Active';

  // Local 1-second visual timer with periodic 5-second persistence sync to Rust.
  useEffect(() => {
    if (!isActivelyPlaying) {
      return;
    }
    const interval = window.setInterval(() => {
      pendingElapsedRef.current += 1;
      setPendingElapsedSecs(pendingElapsedRef.current);
      if (pendingElapsedRef.current >= 5) {
        void flushElapsedTime();
      }
    }, 1000);
    return () => {
      window.clearInterval(interval);
    };
  }, [isActivelyPlaying, flushElapsedTime]);

  const runMutation = useCallback(
    async (task: () => Promise<AppStateSnapshot>) => {
      setIsBusy(true);
      setErrorMessage(null);
      try {
        await flushElapsedTime();
        const snapshot = await task();
        applySnapshot(snapshot);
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

  const selectCell = useCallback((index: number | null) => {
    setSelectedCellsState(index === null ? [] : [index]);
  }, []);

  const toggleSelectCell = useCallback((index: number) => {
    setSelectedCellsState((prev) =>
      prev.includes(index) ? prev.filter((cell) => cell !== index) : [...prev, index],
    );
  }, []);

  const setSelectedCells = useCallback((indices: number[]) => {
    const unique = Array.from(new Set(indices.filter((idx) => idx >= 0 && idx < 81)));
    setSelectedCellsState(unique);
  }, []);

  const closeModal = useCallback(() => {
    setActiveModal(null);
  }, []);

  const startStandardGame = useCallback(
    async (difficulty: Difficulty) => {
      setActiveModal(null);
      await runMutation(() => client.startStandardGame(difficulty));
      selectCell(null);
      setNotesMode(false);
      setActiveTabState('play');
    },
    [client, runMutation],
  );

  const importPuzzle = useCallback(
    async (raw: string): Promise<string | null> => {
      setIsBusy(true);
      setErrorMessage(null);
      try {
        await flushElapsedTime();
        const snapshot = await client.importPuzzle(raw);
        applySnapshot(snapshot);
        selectCell(null);
        setNotesMode(false);
        setActiveModal(null);
        setActiveTabState('play');
        return null;
      } catch (err) {
        return err instanceof Error ? err.message : String(err);
      } finally {
        setIsBusy(false);
      }
    },
    [applySnapshot, client, flushElapsedTime],
  );

  const restartGame = useCallback(async () => {
    setActiveModal(null);
    await runMutation(() => client.restartGame());
    selectCell(null);
    setNotesMode(false);
    setActiveTabState('play');
  }, [client, runMutation, selectCell]);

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
      selectCell(null);
      setNotesMode(false);
      setActiveTabState('play');
    },
    [client, runMutation, selectCell],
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
      if (!target || target.is_given) {
        return;
      }
      const useNote = forceNote || notesMode;
      if (useNote) {
        if (target.value !== null) {
          return;
        }
        playSoundCue('note', mutedRef.current);
        await runMutation(() => client.toggleNote(selectedCell, digit));
      } else {
        await runMutation(() => client.placeDigit(selectedCell, digit));
      }
    },
    [client, game, notesMode, runMutation, selectedCell, selectedCells],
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
    if (!target || target.is_given) {
      return;
    }
    await runMutation(() => client.eraseCell(selectedCell));
  }, [client, game, runMutation, selectedCell]);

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
    setIsBusy(true);
    setErrorMessage(null);
    try {
      await flushElapsedTime();
      const response = await client.requestHint();
      startTransition(() => {
        applySnapshot(response.state);
        selectCell(response.hint.cell);
      });
      playSoundCue('hint', mutedRef.current);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
    } finally {
      setIsBusy(false);
    }
  }, [applySnapshot, client, flushElapsedTime, game]);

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
    setIsBusy(true);
    setErrorMessage(null);
    try {
      await flushElapsedTime();
      const snapshot = await client.dismissHint();
      startTransition(() => {
        applySnapshot(snapshot);
      });
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : String(err));
    } finally {
      setIsBusy(false);
    }
  }, [applySnapshot, client, flushElapsedTime, game]);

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
            setPendingElapsedSecs(0);
            pendingElapsedRef.current = 0;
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
      if (unlistenPause) {
        unlistenPause();
      }
      if (unlistenMenu) {
        unlistenMenu();
      }
    };
  }, [client]);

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
