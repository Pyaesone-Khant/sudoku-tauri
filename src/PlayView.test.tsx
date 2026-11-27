import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { buildCells, buildGame, createMockClient, emptyAppState } from './test/mockSudokuClient';

describe('Sudoku Play View', () => {
  it('starts a Standard Game from welcome screen and places a digit via keyboard', async () => {
    const user = userEvent.setup();
    const client = createMockClient(emptyAppState());

    render(<App client={client} />);
    await user.click(await screen.findByRole('button', { name: /Easy/i }));

    await waitFor(() => {
      expect(screen.getByRole('grid', { name: 'Sudoku board' })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /Row 1, Column 2, empty/i }));
    await user.keyboard('3');

    await waitFor(() => {
      expect(client.placeDigit).toHaveBeenCalledWith(1, 3);
    });
  });

  it('hides board values behind Pause veil and reveals them on Resume', async () => {
    const user = userEvent.setup();
    const client = createMockClient(
      emptyAppState({ current_game: buildGame(), has_in_progress_standard: true }),
    );

    render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    await user.click(screen.getByRole('button', { name: 'Pause' }));
    const pausedDialog = await screen.findByRole('dialog', { name: 'Game paused' });
    expect(pausedDialog).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /Row 1, Column 1, hidden while paused/i }),
    ).toBeInTheDocument();

    await user.click(within(pausedDialog).getByRole('button', { name: 'Resume' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Game paused' })).not.toBeInTheDocument();
    });
  });

  it('displays full score breakdown and Flawless Solve badge upon completion', async () => {
    const client = createMockClient(
      emptyAppState({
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
        last_move_outcome: 'Completed',
      }),
    );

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
    const client = createMockClient(
      emptyAppState({ current_game: buildGame(), has_in_progress_standard: true }),
    );

    render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    await user.click(screen.getByRole('button', { name: 'Hint' }));
    expect(await screen.findByText('Hidden Single')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Apply 3' }));
    await waitFor(() => {
      expect(client.applyHint).toHaveBeenCalledTimes(1);
    });
  });

  it('triggers micro-confetti on the NumberPad when a digit completes all 9 placements', async () => {
    const user = userEvent.setup();
    const client = createMockClient(
      emptyAppState({
        current_game: buildGame({
          correct_digit_counts: [0, 0, 8, 0, 9, 0, 0, 0, 0],
        }),
        has_in_progress_standard: true,
      }),
    );

    render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    expect(screen.queryByTestId('digit-confetti-5')).not.toBeInTheDocument();
    expect(screen.queryByTestId('digit-confetti-3')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Row 1, Column 2, empty/i }));
    await user.keyboard('3');

    expect(await screen.findByTestId('digit-confetti-3')).toBeInTheDocument();
  });

  it('triggers unit completion shimmer wave across all 9 cells when completing a row', async () => {
    const user = userEvent.setup();
    const cells = buildCells();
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

    const client = createMockClient(
      emptyAppState({ current_game: buildGame({ cells }), has_in_progress_standard: true }),
    );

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
    const client = createMockClient(emptyAppState());

    render(<App client={client} />);
    await user.click(await screen.findByRole('button', { name: /Import 81-Char Puzzle/i }));

    const dialog = await screen.findByRole('dialog', { name: 'Import Puzzle' });
    const textarea = within(dialog).getByLabelText('81-character Puzzle string');

    await user.type(textarea, '12345');
    await user.click(within(dialog).getByRole('button', { name: /Validate & Play/i }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('81 cells');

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
    const client = createMockClient(
      emptyAppState({
        current_game: buildGame({ solve_time_secs: 45 }),
        has_in_progress_standard: true,
      }),
    );

    render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    await user.click(screen.getByRole('button', { name: 'Keyboard Shortcuts' }));
    const shortcutsDialog = await screen.findByRole('dialog', { name: 'Keyboard Shortcuts' });
    await user.click(within(shortcutsDialog).getByRole('button', { name: 'Close dialog' }));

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

    const client = createMockClient(
      emptyAppState({ current_game: buildGame(), has_in_progress_standard: true }),
    );

    const { rerender } = render(<App client={client} />);
    await screen.findByRole('grid', { name: 'Sudoku board' });

    await user.click(screen.getByRole('button', { name: /Row 1, Column 2, empty/i }));
    await user.keyboard('{Shift>}');
    await user.click(screen.getByRole('button', { name: /Enter 4, 9 remaining/i }));
    await user.keyboard('{/Shift}');

    await waitFor(() => {
      expect(client.toggleNote).toHaveBeenCalledWith(1, 4);
    });

    const solvedClient = createMockClient(
      emptyAppState({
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
        last_move_outcome: 'Completed',
      }),
    );

    rerender(<App client={solvedClient} />);
    const victoryDialog = await screen.findByRole('dialog', { name: 'Puzzle completed' });
    await user.click(within(victoryDialog).getByRole('button', { name: /Copy Result/i }));
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Final Score 2,500'));
    });
  });

  it('auto-fills Notes via Auto-Notes CTA and Shift+N shortcut', async () => {
    const user = userEvent.setup();
    const client = createMockClient(
      emptyAppState({ current_game: buildGame(), has_in_progress_standard: true }),
    );

    render(<App client={client} />);
    await user.click(await screen.findByRole('button', { name: 'Auto-Notes' }));
    expect(client.autoFillNotes).toHaveBeenCalledTimes(1);

    await user.keyboard('{Shift>}N{/Shift}');
    expect(client.autoFillNotes).toHaveBeenCalledTimes(2);
  });

  it('supports Shift+Click multi-cell selection for batch Note toggling', async () => {
    const user = userEvent.setup();
    const client = createMockClient(
      emptyAppState({ current_game: buildGame(), has_in_progress_standard: true }),
    );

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
    const client = createMockClient(
      emptyAppState({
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
      }),
    );

    render(<App client={client} />);
    const pairCell = await screen.findByRole('button', { name: /Row 1, Column 2/i });
    const elimCell = screen.getByRole('button', { name: /Row 1, Column 4/i });

    const focusMarks = pairCell.querySelectorAll('[data-hint-role="focus"]');
    expect(Array.from(focusMarks).map((el) => el.textContent)).toEqual(['3', '6']);

    const elimMarks = elimCell.querySelectorAll('[data-hint-role="eliminate"]');
    expect(Array.from(elimMarks).map((el) => el.textContent)).toEqual(['3']);
  });

  it('locks correctly solved cells against accidental overwrite and erase while keeping them selectable', async () => {
    const user = userEvent.setup();
    const cells = buildCells([
      {},
      { index: 1, value: 3, is_given: false, is_mistake: false },
    ]);
    const client = createMockClient(
      emptyAppState({ current_game: buildGame({ cells }), has_in_progress_standard: true }),
    );

    render(<App client={client} />);
    const solvedCell = await screen.findByRole('button', { name: /Row 1, Column 2, 3$/i });

    await user.click(solvedCell);
    expect(solvedCell).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Erase' })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Enter 4,/i })).toBeDisabled();

    await user.keyboard('4');
    await user.keyboard('{Backspace}');

    expect(client.placeDigit).not.toHaveBeenCalled();
    expect(client.eraseCell).not.toHaveBeenCalled();
  });

  it('keeps Mistake cells editable and erasable when Mistake Alerts are enabled', async () => {
    const user = userEvent.setup();
    const cells = buildCells([
      {},
      { index: 1, value: 9, is_given: false, is_mistake: true },
    ]);
    const client = createMockClient(
      emptyAppState({ current_game: buildGame({ cells }), has_in_progress_standard: true }),
    );

    render(<App client={client} />);
    const mistakeCell = await screen.findByRole('button', {
      name: /Row 1, Column 2, 9, Mistake/i,
    });

    await user.click(mistakeCell);
    expect(screen.getByRole('button', { name: 'Erase' })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Enter 3,/i })).toBeEnabled();

    await user.keyboard('3');
    await waitFor(() => {
      expect(client.placeDigit).toHaveBeenCalledWith(1, 3);
    });
  });

  it('allows editing filled non-Given cells when Mistake Alerts are disabled so correctness is not leaked', async () => {
    const user = userEvent.setup();
    window.localStorage.setItem(
      'sudoku.preferences.v1',
      JSON.stringify({
        theme: 'system',
        muted: false,
        highlightPeers: true,
        highlightSameDigit: true,
        showMistakeAlerts: false,
      }),
    );

    const cells = buildCells([
      {},
      { index: 1, value: 3, is_given: false, is_mistake: false },
    ]);
    const client = createMockClient(
      emptyAppState({ current_game: buildGame({ cells }), has_in_progress_standard: true }),
    );

    render(<App client={client} />);
    const filledCell = await screen.findByRole('button', { name: /Row 1, Column 2, 3$/i });

    await user.click(filledCell);
    expect(screen.getByRole('button', { name: 'Erase' })).toBeEnabled();
    expect(screen.getByRole('button', { name: /Enter 4,/i })).toBeEnabled();

    await user.keyboard('4');
    await waitFor(() => {
      expect(client.placeDigit).toHaveBeenCalledWith(1, 4);
    });
  });
});
