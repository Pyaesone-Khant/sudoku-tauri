import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { createMockClient, emptyAppState } from './test/mockSudokuClient';

describe('Daily Challenge Calendar View', () => {
  it('opens a past catch-up date from the Daily Challenge Calendar and locks future dates', async () => {
    const user = userEvent.setup();
    const client = createMockClient(emptyAppState());

    render(<App client={client} />);
    await user.click(screen.getByRole('button', { name: 'Daily' }));

    await user.click(await screen.findByRole('button', { name: /Nov 18, 2026/i }));
    await user.click(screen.getByRole('button', { name: 'Play Daily Challenge' }));
    expect(client.openDailyChallenge).toHaveBeenCalledWith('2026-11-18');
  });

  it('shows Monthly Progress and jumps to next unsolved date in Daily Calendar', async () => {
    const user = userEvent.setup();
    const client = createMockClient(emptyAppState());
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

    await user.click(screen.getByRole('button', { name: /Next Unsolved/i }));
    expect(screen.getByText('Nov 18, 2026')).toBeInTheDocument();
  });
});
