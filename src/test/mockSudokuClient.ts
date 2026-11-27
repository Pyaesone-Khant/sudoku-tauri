import { vi } from 'vitest';
import type { SudokuClient } from '../api/sudokuClient';
import type { AppStateSnapshot, CellSnapshot, GameSnapshot } from '../api/types';

/** Builds an 81-cell Sudoku grid with cell 0 seeded as Given 5 and optional cell overrides. */
export function buildCells(overrides: Partial<CellSnapshot>[] = []): CellSnapshot[] {
  return Array.from({ length: 81 }, (_, index) => ({
    index,
    value: index === 0 ? 5 : null,
    is_given: index === 0,
    is_mistake: false,
    is_hinted: false,
    notes: [],
    ...overrides[index],
  }));
}

/** Builds a default Active Easy Standard GameSnapshot with optional overrides. */
export function buildGame(partial: Partial<GameSnapshot> = {}): GameSnapshot {
  return {
    id: 1,
    kind: { type: 'Standard' },
    difficulty: 'Easy',
    status: 'Active',
    cells: buildCells(),
    mistakes: 0,
    hints_used: 0,
    solve_time_secs: 45,
    score: {
      earned_score: 0,
      time_bonus: 0,
      mistake_penalty: 0,
      hint_penalty: 0,
      total_penalty: 0,
      final_score: 0,
    },
    flawless: true,
    active_hint: null,
    can_undo: false,
    can_redo: false,
    correct_digit_counts: [0, 0, 0, 0, 1, 0, 0, 0, 0],
    puzzle_string: '5'.padEnd(81, '0'),
    ...partial,
  };
}

/** Convenience factory for an empty Welcome-screen `AppStateSnapshot`. */
export function emptyAppState(partial: Partial<AppStateSnapshot> = {}): AppStateSnapshot {
  return {
    active_slot: 'Standard',
    current_game: null,
    has_in_progress_standard: false,
    in_progress_daily_date: null,
    today: { year: 2026, month: 11, day: 19 },
    last_move_outcome: null,
    ...partial,
  };
}

/** Creates an in-memory Vitest mock `SudokuClient` for isolated frontend integration tests. */
export function createMockClient(initial: AppStateSnapshot): SudokuClient {
  let current = initial;
  return {
    getAppState: vi.fn(async () => current),
    startStandardGame: vi.fn(async (difficulty) => {
      current = {
        ...current,
        active_slot: 'Standard',
        has_in_progress_standard: true,
        current_game: buildGame({ difficulty }),
        last_move_outcome: null,
      };
      return current;
    }),
    importPuzzle: vi.fn(async (raw: string) => {
      const cleaned = raw.replace(/\s+/g, '');
      if (cleaned.length !== 81) {
        throw new Error(`puzzle string must contain 81 cells (found ${cleaned.length})`);
      }
      current = {
        ...current,
        active_slot: 'Standard',
        has_in_progress_standard: true,
        current_game: buildGame({
          id: 99,
          kind: { type: 'Imported' },
          difficulty: 'Medium',
          puzzle_string: cleaned,
        }),
        last_move_outcome: null,
      };
      return current;
    }),
    restartGame: vi.fn(async () => {
      current = {
        ...current,
        current_game: buildGame({
          id: (current.current_game?.id ?? 1) + 1,
          mistakes: 0,
          hints_used: 0,
          solve_time_secs: 0,
        }),
        last_move_outcome: null,
      };
      return current;
    }),
    openDailyChallenge: vi.fn(async () => current),
    switchActiveSlot: vi.fn(async () => current),
    placeDigit: vi.fn(async (cell, digit) => {
      const cells = (current.current_game?.cells ?? buildCells()).map((c) =>
        c.index === cell ? { ...c, value: digit, is_mistake: digit === 9 } : c,
      );
      const isMistake = digit === 9;
      const counts = [
        ...(current.current_game?.correct_digit_counts ?? [0, 0, 0, 0, 1, 0, 0, 0, 0]),
      ];
      if (!isMistake && digit >= 1 && digit <= 9) {
        counts[digit - 1] = Math.min(9, (counts[digit - 1] ?? 0) + 1);
      }
      current = {
        ...current,
        current_game: buildGame({
          ...current.current_game,
          cells,
          correct_digit_counts: counts,
          mistakes: (current.current_game?.mistakes ?? 0) + (isMistake ? 1 : 0),
          can_undo: true,
          score: {
            earned_score: isMistake ? 0 : 50,
            time_bonus: 0,
            mistake_penalty: isMistake ? 100 : 0,
            hint_penalty: 0,
            total_penalty: isMistake ? 100 : 0,
            final_score: isMistake ? 0 : 50,
          },
        }),
        last_move_outcome: isMistake ? 'Mistake' : 'Correct',
      };
      return current;
    }),
    toggleNote: vi.fn(async (cell, digit) => {
      const cells = (current.current_game?.cells ?? buildCells()).map((c) =>
        c.index === cell ? { ...c, notes: [digit] } : c,
      );
      current = {
        ...current,
        current_game: buildGame({ ...current.current_game, cells, can_undo: true }),
      };
      return current;
    }),
    autoFillNotes: vi.fn(async () => {
      const cells = (current.current_game?.cells ?? buildCells()).map((c) =>
        c.is_given || c.value !== null ? c : { ...c, notes: [1, 2, 3] },
      );
      current = {
        ...current,
        current_game: buildGame({ ...current.current_game, cells, can_undo: true }),
      };
      return current;
    }),
    toggleNotesBatch: vi.fn(async (targetCells: number[], digit: number) => {
      const targetSet = new Set(targetCells);
      const cells = (current.current_game?.cells ?? buildCells()).map((c) => {
        if (!targetSet.has(c.index) || c.is_given || c.value !== null) {
          return c;
        }
        const has = c.notes.includes(digit);
        return {
          ...c,
          notes: has ? c.notes.filter((d) => d !== digit) : [...c.notes, digit],
        };
      });
      current = {
        ...current,
        current_game: buildGame({ ...current.current_game, cells, can_undo: true }),
      };
      return current;
    }),
    eraseCell: vi.fn(async () => current),
    undo: vi.fn(async () => current),
    redo: vi.fn(async () => current),
    requestHint: vi.fn(async () => {
      const hint = {
        kind: 'PlaceDigit' as const,
        cell: 1,
        digit: 3,
        technique: 'HiddenSingle' as const,
        explanation: 'Hidden Single: 3 can only go in Row 1, Column 2.',
        highlight_cells: [1],
      };
      current = {
        ...current,
        current_game: buildGame({
          ...current.current_game,
          hints_used: 1,
          active_hint: hint,
        }),
      };
      return { state: current, hint };
    }),
    applyHint: vi.fn(async () => {
      const cells = (current.current_game?.cells ?? buildCells()).map((c) =>
        c.index === 1 ? { ...c, value: 3, is_hinted: true } : c,
      );
      current = {
        ...current,
        current_game: buildGame({
          ...current.current_game,
          cells,
          active_hint: null,
        }),
        last_move_outcome: 'Correct',
      };
      return current;
    }),
    dismissHint: vi.fn(async () => current),
    pauseGame: vi.fn(async () => {
      current = {
        ...current,
        current_game: buildGame({ ...current.current_game, status: 'Paused' }),
      };
      return current;
    }),
    resumeGame: vi.fn(async () => {
      current = {
        ...current,
        current_game: buildGame({ ...current.current_game, status: 'Active' }),
      };
      return current;
    }),
    syncSolveTime: vi.fn(async () => current),
    getDailyCalendar: vi.fn(async () => ({
      year: 2026,
      month: 11,
      today: { year: 2026, month: 11, day: 19 },
      daily_streak_current: 3,
      daily_streak_best: 5,
      days: [
        {
          date: { year: 2026, month: 11, day: 18 },
          difficulty: 'Medium' as const,
          state: { status: 'Playable' as const },
        },
        {
          date: { year: 2026, month: 11, day: 19 },
          difficulty: 'Hard' as const,
          state: { status: 'Playable' as const },
        },
        {
          date: { year: 2026, month: 11, day: 20 },
          difficulty: 'Hard' as const,
          state: { status: 'FutureLocked' as const },
        },
      ],
    })),
    getStats: vi.fn(async () => ({
      by_difficulty: [
        {
          difficulty: 'Easy' as const,
          games_completed: 4,
          games_abandoned: 1,
          best_score: 2600,
          avg_score: 2300,
          best_time_secs: 120,
          avg_time_secs: 180,
          flawless_solves: 2,
          recent_trend: [
            {
              final_score: 2100,
              solve_time_secs: 240,
              flawless: false,
              completed_on: { year: 2026, month: 11, day: 17 },
            },
            {
              final_score: 2600,
              solve_time_secs: 120,
              flawless: true,
              completed_on: { year: 2026, month: 11, day: 18 },
            },
          ],
        },
        {
          difficulty: 'Hard' as const,
          games_completed: 1,
          games_abandoned: 0,
          best_score: 4100,
          avg_score: 4100,
          best_time_secs: 420,
          avg_time_secs: 420,
          flawless_solves: 1,
        },
      ],
      win_streak_current: 2,
      win_streak_best: 4,
      daily_streak_current: 3,
      daily_streak_best: 5,
      recent_history: [
        {
          id: 9,
          kind: { type: 'Daily' as const, date: { year: 2026, month: 11, day: 19 } },
          difficulty: 'Hard' as const,
          solve_time_secs: 420,
          mistakes: 0,
          hints_used: 0,
          score: {
            earned_score: 3000,
            time_bonus: 1100,
            mistake_penalty: 0,
            hint_penalty: 0,
            total_penalty: 0,
            final_score: 4100,
          },
          flawless: true,
          completed_on: { year: 2026, month: 11, day: 19 },
        },
      ],
    })),
    onAutoPaused: vi.fn(async () => () => {}),
  };
}
