import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SudokuClient } from './api/sudokuClient';
import type { AppStateSnapshot, CellSnapshot, GameSnapshot } from './api/types';
import { App } from './App';
import { DARK_THEME, LIGHT_THEME } from './theme/theme';

function buildCells(overrides: Partial<CellSnapshot>[] = []): CellSnapshot[] {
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

function buildGame(partial: Partial<GameSnapshot> = {}): GameSnapshot {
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

function createMockClient(initial: AppStateSnapshot): SudokuClient {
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
      const counts = [...(current.current_game?.correct_digit_counts ?? [0, 0, 0, 0, 1, 0, 0, 0, 0])];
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

describe('Sudoku Play View', () => {
  it('starts a Standard Game from welcome screen and places a digit via keyboard', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: null,
      has_in_progress_standard: false,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await user.click(await screen.findByRole('button', { name: /Easy/i }));

    await waitFor(() => {
      expect(screen.getByRole('grid', { name: 'Sudoku board' })).toBeInTheDocument();
    });

    // Select editable cell (Row 1, Column 2) and press '3'.
    await user.click(screen.getByRole('button', { name: /Row 1, Column 2, empty/i }));
    await user.keyboard('3');

    await waitFor(() => {
      expect(client.placeDigit).toHaveBeenCalledWith(1, 3);
    });
  });

  it('hides board values behind Pause veil and reveals them on Resume', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame(),
      has_in_progress_standard: true,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    await user.click(screen.getByRole('button', { name: 'Pause' }));
    const pausedDialog = await screen.findByRole('dialog', { name: 'Game paused' });
    expect(pausedDialog).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Row 1, Column 1, hidden while paused/i })).toBeInTheDocument();

    await user.click(within(pausedDialog).getByRole('button', { name: 'Resume' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Game paused' })).not.toBeInTheDocument();
    });
  });

  it('displays full score breakdown and Flawless Solve badge upon completion', async () => {
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame({
        status: 'Completed',
        solve_time_secs: 150,
        flawless: true,
        score: {
          earned_score: 2000,
          time_bonus: 500,
          mistake_penalty: 0,
          hint_penalty: 0,
          total_penalty: 0,
          final_score: 2500,
        },
      }),
      has_in_progress_standard: false,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: 'Completed',
    });

    render(<App client={client} />);
    const dialog = await screen.findByRole('dialog', { name: 'Puzzle completed' });
    expect(screen.getByTestId('victory-confetti')).toBeInTheDocument();
    expect(within(dialog).getByText('Flawless Solve')).toBeInTheDocument();
    expect(within(dialog).getByText('2,500')).toBeInTheDocument();
    expect(within(dialog).getByText('+2,000')).toBeInTheDocument();
    expect(within(dialog).getByText('+500')).toBeInTheDocument();
  });

  it('requests and applies a Smart Hint showing the technique explanation', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame(),
      has_in_progress_standard: true,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    await user.click(screen.getByRole('button', { name: 'Hint' }));
    expect(await screen.findByText('Hidden Single')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Apply 3' }));
    await waitFor(() => {
      expect(client.applyHint).toHaveBeenCalledTimes(1);
    });
  });

  it('opens a past catch-up date from the Daily Challenge Calendar and locks future dates', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: null,
      has_in_progress_standard: false,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await user.click(screen.getByRole('button', { name: 'Daily' }));

    // Select past date Nov 18 and click Play Daily Challenge
    await user.click(await screen.findByRole('button', { name: /Nov 18, 2026/i }));
    await user.click(screen.getByRole('button', { name: 'Play Daily Challenge' }));
    expect(client.openDailyChallenge).toHaveBeenCalledWith('2026-11-18');
  });

  it('switches Difficulty tabs on the Stats view and displays Win Streak, Daily Streak, and Recent History', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: null,
      has_in_progress_standard: false,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await user.click(screen.getByRole('button', { name: 'Stats' }));

    expect(await screen.findByText('Win Streak')).toBeInTheDocument();
    expect(screen.getByText('Daily Streak')).toBeInTheDocument();
    expect(screen.getByText('2,600')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Hard' }));
    expect(screen.getAllByText('4,100').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/Daily · Nov 19, 2026/)).toBeInTheDocument();
  });

  it('triggers micro-confetti on the NumberPad when a digit completes all 9 placements', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame({
        // Digit 3 has 8 placed; digit 5 already has 9 placed (must not misfire on load).
        correct_digit_counts: [0, 0, 8, 0, 9, 0, 0, 0, 0],
      }),
      has_in_progress_standard: true,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    expect(screen.queryByTestId('digit-confetti-5')).not.toBeInTheDocument();
    expect(screen.queryByTestId('digit-confetti-3')).not.toBeInTheDocument();

    // Place the 9th copy of digit 3 -> triggers micro-confetti for digit 3.
    await user.click(screen.getByRole('button', { name: /Row 1, Column 2, empty/i }));
    await user.keyboard('3');

    expect(await screen.findByTestId('digit-confetti-3')).toBeInTheDocument();
  });

  it('triggers unit completion shimmer wave across all 9 cells when completing a row', async () => {
    const user = userEvent.setup();
    const cells = buildCells();
    // Pre-fill Row 1 columns 1..8 (indices 0..7) so placing column 9 (index 8) completes Row 1.
    for (let c = 0; c < 8; c += 1) {
      cells[c] = {
        index: c,
        value: c + 1,
        is_given: c === 0,
        is_mistake: false,
        is_hinted: false,
        notes: [],
      };
    }

    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame({ cells }),
      has_in_progress_standard: true,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    await user.click(screen.getByRole('button', { name: /Row 1, Column 9, empty/i }));
    await user.keyboard('8');

    await waitFor(() => {
      const col1 = screen.getByRole('button', { name: /Row 1, Column 1,/i });
      const col9 = screen.getByRole('button', { name: /Row 1, Column 9,/i });
      expect(col1.className).toContain('animate-cell-complete');
      expect(col9.className).toContain('animate-cell-complete');
    });
  });

  it('validates and imports an 81-char Puzzle via ImportPuzzleDialog', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: null,
      has_in_progress_standard: false,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await user.click(await screen.findByRole('button', { name: /Import 81-Char Puzzle/i }));

    const dialog = await screen.findByRole('dialog', { name: 'Import Puzzle' });
    const textarea = within(dialog).getByLabelText('81-character Puzzle string');

    // Invalid short input shows inline error without closing modal.
    await user.type(textarea, '12345');
    await user.click(within(dialog).getByRole('button', { name: /Validate & Play/i }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('81 cells');

    // Valid 81-char string succeeds and launches Imported Puzzle.
    const valid81 =
      '530070000600195000098000060800060003400803001700020006060000280000419005000080079';
    await user.clear(textarea);
    await user.type(textarea, valid81);
    await user.click(within(dialog).getByRole('button', { name: /Validate & Play/i }));

    await waitFor(() => {
      expect(client.importPuzzle).toHaveBeenCalledWith(valid81);
      expect(screen.getByText('Imported Puzzle')).toBeInTheDocument();
    });
  });

  it('prompts confirmation before Restarting a Game with progress and opens Shortcuts via TitleBar', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame({ solve_time_secs: 45 }),
      has_in_progress_standard: true,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    // Open Shortcuts sheet from TitleBar button
    await user.click(screen.getByRole('button', { name: 'Keyboard Shortcuts' }));
    const shortcutsDialog = await screen.findByRole('dialog', { name: 'Keyboard Shortcuts' });
    await user.click(within(shortcutsDialog).getByRole('button', { name: 'Close dialog' }));

    // Restart prompts confirmation because solve_time_secs > 0
    await user.click(screen.getByRole('button', { name: 'Restart' }));
    const restartDialog = await screen.findByRole('dialog', { name: 'Restart Puzzle' });
    await user.click(within(restartDialog).getByRole('button', { name: 'Restart' }));

    await waitFor(() => {
      expect(client.restartGame).toHaveBeenCalledTimes(1);
    });
  });

  it('toggles Note with Shift+Click on NumberPad and copies solved result to clipboard', async () => {
    const user = userEvent.setup();
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame(),
      has_in_progress_standard: true,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    const { rerender } = render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    await user.click(screen.getByRole('button', { name: /Row 1, Column 2, empty/i }));
    await user.keyboard('{Shift>}');
    await user.click(screen.getByRole('button', { name: /Enter 4, 9 remaining/i }));
    await user.keyboard('{/Shift}');

    await waitFor(() => {
      expect(client.toggleNote).toHaveBeenCalledWith(1, 4);
    });

    // Verify Copy Result on VictorySummary
    const solvedClient = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame({
        status: 'Completed',
        solve_time_secs: 150,
        flawless: true,
        score: {
          earned_score: 2000,
          time_bonus: 500,
          mistake_penalty: 0,
          hint_penalty: 0,
          total_penalty: 0,
          final_score: 2500,
        },
      }),
      has_in_progress_standard: false,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: 'Completed',
    });

    rerender(<App client={solvedClient} />);
    const victoryDialog = await screen.findByRole('dialog', { name: 'Puzzle completed' });
    await user.click(within(victoryDialog).getByRole('button', { name: /Copy Result/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Final Score 2,500'));
    });
  });

  it('applies centralized theme tokens from theme.ts when switching Light and Dark modes', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: null,
      has_in_progress_standard: false,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await user.click(await screen.findByRole('button', { name: 'Appearance settings' }));

    const settings = await screen.findByRole('dialog', { name: 'Settings' });
    await user.click(within(settings).getByRole('button', { name: 'Dark' }));
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.style.getPropertyValue('--cta-primary-bg')).toBe(
      DARK_THEME['--cta-primary-bg'],
    );

    await user.click(within(settings).getByRole('button', { name: 'Light' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.style.getPropertyValue('--cta-primary-bg')).toBe(
      LIGHT_THEME['--cta-primary-bg'],
    );
  });

  it('elevates TitleBar header stacking context and isolates Settings popover pointer events from drag/outside-close', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: null,
      has_in_progress_standard: false,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    const header = screen.getByRole('banner');
    expect(header.className).toContain('z-30');

    await user.click(await screen.findByRole('button', { name: 'Appearance settings' }));
    const settings = await screen.findByRole('dialog', { name: 'Settings' });

    const documentMouseDown = vi.fn();
    document.addEventListener('mousedown', documentMouseDown);
    try {
      await user.click(within(settings).getByRole('button', { name: 'Dark' }));
      expect(documentMouseDown).not.toHaveBeenCalled();
      expect(screen.getByRole('dialog', { name: 'Settings' })).toBeInTheDocument();
      expect(document.documentElement.dataset.theme).toBe('dark');

      await user.click(within(settings).getByRole('button', { name: 'System' }));
      expect(document.documentElement.dataset.theme).toBe('light');

      await user.click(within(settings).getByRole('button', { name: 'Light' }));
      expect(document.documentElement.dataset.theme).toBe('light');
    } finally {
      document.removeEventListener('mousedown', documentMouseDown);
    }
  });

  it('auto-fills Notes via Auto-Notes CTA and Shift+N shortcut', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame(),
      has_in_progress_standard: true,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await user.click(await screen.findByRole('button', { name: 'Auto-Notes' }));
    expect(client.autoFillNotes).toHaveBeenCalledTimes(1);

    await user.keyboard('{Shift>}N{/Shift}');
    expect(client.autoFillNotes).toHaveBeenCalledTimes(2);
  });

  it('supports Shift+Click multi-cell selection for batch Note toggling', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame(),
      has_in_progress_standard: true,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    const cell1 = await screen.findByRole('button', { name: /Row 1, Column 2, empty/i });
    const cell2 = screen.getByRole('button', { name: /Row 1, Column 3, empty/i });

    await user.click(cell1);
    await user.keyboard('{Shift>}');
    await user.click(cell2);
    await user.keyboard('{/Shift}');

    expect(cell1).toHaveAttribute('aria-pressed', 'true');
    expect(cell2).toHaveAttribute('aria-pressed', 'true');

    await user.click(screen.getByRole('button', { name: /Enter 7/i }));
    expect(client.toggleNotesBatch).toHaveBeenCalledWith([1, 2], 7);
  });

  it('highlights focus and elimination candidates inside Notes when Smart Hint is active', async () => {
    const cells = buildCells([
      {},
      { index: 1, notes: [3, 6] },
      { index: 2, notes: [3, 6] },
      { index: 3, notes: [3, 9] },
    ]);
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame({
        cells,
        active_hint: {
          kind: 'PlaceDigit',
          cell: 4,
          digit: 9,
          technique: 'NakedPair',
          explanation: 'Naked Pair: eliminating candidates unlocks 9.',
          highlight_cells: [1, 2, 4],
          focus_candidates: [
            { cell: 1, digit: 3 },
            { cell: 1, digit: 6 },
            { cell: 2, digit: 3 },
            { cell: 2, digit: 6 },
          ],
          eliminate_candidates: [{ cell: 3, digit: 3 }],
        },
      }),
      has_in_progress_standard: true,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    const pairCell = await screen.findByRole('button', { name: /Row 1, Column 2/i });
    const elimCell = screen.getByRole('button', { name: /Row 1, Column 4/i });

    const focusMarks = pairCell.querySelectorAll('[data-hint-role="focus"]');
    expect(Array.from(focusMarks).map((el) => el.textContent)).toEqual(['3', '6']);

    const elimMarks = elimCell.querySelectorAll('[data-hint-role="eliminate"]');
    expect(Array.from(elimMarks).map((el) => el.textContent)).toEqual(['3']);
  });

  it('shows Monthly Progress and jumps to next unsolved date in Daily Calendar', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: null,
      has_in_progress_standard: false,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });
    vi.mocked(client.getDailyCalendar).mockResolvedValueOnce({
      year: 2026,
      month: 11,
      today: { year: 2026, month: 11, day: 19 },
      daily_streak_current: 1,
      daily_streak_best: 3,
      days: [
        {
          date: { year: 2026, month: 11, day: 17 },
          difficulty: 'Easy',
          state: { status: 'Playable' },
        },
        {
          date: { year: 2026, month: 11, day: 18 },
          difficulty: 'Medium',
          state: { status: 'Playable' },
        },
        {
          date: { year: 2026, month: 11, day: 19 },
          difficulty: 'Hard',
          state: {
            status: 'Completed',
            record: {
              id: 5,
              kind: { type: 'Daily', date: { year: 2026, month: 11, day: 19 } },
              difficulty: 'Hard',
              solve_time_secs: 300,
              mistakes: 0,
              hints_used: 0,
              score: {
                earned_score: 3000,
                time_bonus: 500,
                mistake_penalty: 0,
                hint_penalty: 0,
                total_penalty: 0,
                final_score: 3500,
              },
              flawless: true,
              completed_on: { year: 2026, month: 11, day: 19 },
            },
          },
        },
        {
          date: { year: 2026, month: 11, day: 20 },
          difficulty: 'Hard',
          state: { status: 'FutureLocked' },
        },
      ],
    });

    render(<App client={client} />);
    await user.click(screen.getByRole('button', { name: 'Daily' }));

    expect(await screen.findByText('1 / 3 solved')).toBeInTheDocument();
    expect(screen.getByText('1 Flawless')).toBeInTheDocument();

    // Today (Nov 19) is completed; clicking "Next Unsolved" jumps to the latest unsolved catch-up day (Nov 18).
    await user.click(screen.getByRole('button', { name: /Next Unsolved/i }));
    expect(screen.getByText('Nov 18, 2026')).toBeInTheDocument();
  });

  it('renders Score and Solve Time trend SVG charts on StatsView', async () => {
    const user = userEvent.setup();
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: null,
      has_in_progress_standard: false,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);
    await user.click(screen.getByRole('button', { name: 'Stats' }));

    expect(await screen.findByRole('img', { name: 'Easy Final Score trend' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Solve Time' }));
    expect(screen.getByRole('img', { name: 'Easy Solve Time trend' })).toBeInTheDocument();
  });

  it('toggles Play-Rules preferences (Mistake alerts, matching digits, peer highlights) via Settings', async () => {
    const user = userEvent.setup();
    const cells = buildCells();
    cells[1] = { ...cells[1]!, value: 9, is_mistake: true };
    cells[10] = { ...cells[10]!, value: 5 };
    const client = createMockClient({
      active_slot: 'Standard',
      current_game: buildGame({ cells, mistakes: 1 }),
      has_in_progress_standard: true,
      in_progress_daily_date: null,
      today: { year: 2026, month: 11, day: 19 },
      last_move_outcome: null,
    });

    render(<App client={client} />);

    // Mistake badge visible initially.
    expect(await screen.findByRole('button', { name: 'Row 1, Column 2, 9, Mistake' })).toBeInTheDocument();

    // Select Given 5 at R1C1 -> matches R2C2 (cell 10) and peers with R1C3 (cell 2).
    await user.click(screen.getByRole('button', { name: 'Row 1, Column 1, 5, Given' }));
    expect(screen.getByRole('button', { name: 'Row 2, Column 2, 5' }).className).toContain(
      '--cell-same-digit',
    );
    expect(screen.getByRole('button', { name: 'Row 1, Column 3, empty' }).className).toContain(
      '--cell-peer',
    );

    // Open Settings and disable Mistake alerts + matching digits + peer highlights.
    await user.click(screen.getByRole('button', { name: 'Appearance settings' }));
    const settings = await screen.findByRole('dialog', { name: 'Settings' });

    await user.click(within(settings).getByRole('switch', { name: 'Show Mistake alerts' }));
    await user.click(within(settings).getByRole('switch', { name: 'Highlight matching digits' }));
    await user.click(within(settings).getByRole('switch', { name: 'Highlight row, col & box' }));

    // Mistake styling & label hidden when showMistakeAlerts is false.
    const mistCell = screen.getByRole('button', { name: 'Row 1, Column 2, 9' });
    expect(mistCell.className).not.toContain('--cell-mistake-bg');
    expect(screen.getByRole('button', { name: 'Row 2, Column 2, 5' }).className).not.toContain(
      '--cell-same-digit',
    );
    expect(screen.getByRole('button', { name: 'Row 1, Column 3, empty' }).className).not.toContain(
      '--cell-peer',
    );

    // Re-enable Mistake alerts so persisted localStorage stays clean for subsequent runs.
    await user.click(within(settings).getByRole('switch', { name: 'Show Mistake alerts' }));
    await user.click(within(settings).getByRole('switch', { name: 'Highlight matching digits' }));
    await user.click(within(settings).getByRole('switch', { name: 'Highlight row, col & box' }));
    expect(screen.getByRole('button', { name: 'Row 1, Column 2, 9, Mistake' })).toBeInTheDocument();
  });
});
