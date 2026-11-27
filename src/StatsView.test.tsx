import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { CompletedGameRecord } from './api/types';
import { App } from './App';
import { createMockClient, emptyAppState } from './test/mockSudokuClient';

function buildHistoryRecords(count: number): CompletedGameRecord[] {
  return Array.from({ length: count }, (_, idx) => ({
    id: count - idx,
    kind: { type: 'Standard' as const },
    difficulty: 'Easy' as const,
    solve_time_secs: 120 + idx,
    mistakes: 0,
    hints_used: 0,
    score: {
      earned_score: 2000 + idx,
      time_bonus: 0,
      mistake_penalty: 0,
      hint_penalty: 0,
      total_penalty: 0,
      final_score: 2000 + idx,
    },
    flawless: true,
    completed_on: { year: 2026, month: 11, day: 19 },
  }));
}

describe('Stats View', () => {
  it('switches Difficulty tabs on the Stats view and displays Win Streak, Daily Streak, and Recent History', async () => {
    const user = userEvent.setup();
    const client = createMockClient(emptyAppState());

    render(<App client={client} />);
    await user.click(screen.getByRole('button', { name: 'Stats' }));

    expect(await screen.findByText('Win Streak')).toBeInTheDocument();
    expect(screen.getByText('Daily Streak')).toBeInTheDocument();
    expect(screen.getByText('2,600')).toBeInTheDocument();
    expect(screen.queryByRole('navigation', { name: 'Recent History pagination' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: 'Hard' }));
    expect(screen.getAllByText('4,100').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Nov 19, 2026')).toBeInTheDocument();
  });

  it('renders Score and Solve Time trend SVG charts on StatsView', async () => {
    const user = userEvent.setup();
    const client = createMockClient(emptyAppState());

    render(<App client={client} />);
    await user.click(screen.getByRole('button', { name: 'Stats' }));

    expect(await screen.findByRole('img', { name: 'Easy Final Score trend' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Solve Time' }));
    expect(screen.getByRole('img', { name: 'Easy Solve Time trend' })).toBeInTheDocument();
  });

  it('paginates Recent History at 10 items per page with Previous and Next controls', async () => {
    const user = userEvent.setup();
    const client = createMockClient(emptyAppState());
    const baseStats = await client.getStats();
    client.getStats = vi.fn(async () => ({
      ...baseStats,
      recent_history: buildHistoryRecords(23),
    }));

    render(<App client={client} />);
    await user.click(screen.getByRole('button', { name: 'Stats' }));

    const nav = await screen.findByRole('navigation', { name: 'Recent History pagination' });
    const rows = () => screen.getAllByRole('row').slice(1);

    expect(rows()).toHaveLength(10);
    expect(within(nav).getByText('Showing 1–10 of 23')).toBeInTheDocument();
    expect(within(nav).getByText('Page 1 of 3')).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Previous page' })).toBeDisabled();
    expect(within(nav).getByRole('button', { name: 'Next page' })).toBeEnabled();
    expect(screen.getByText('2,000')).toBeInTheDocument();
    expect(screen.queryByText('2,010')).not.toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Next page' }));
    expect(rows()).toHaveLength(10);
    expect(within(nav).getByText('Showing 11–20 of 23')).toBeInTheDocument();
    expect(within(nav).getByText('Page 2 of 3')).toBeInTheDocument();
    expect(screen.getByText('2,010')).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Next page' }));
    expect(rows()).toHaveLength(3);
    expect(within(nav).getByText('Showing 21–23 of 23')).toBeInTheDocument();
    expect(within(nav).getByText('Page 3 of 3')).toBeInTheDocument();
    expect(within(nav).getByRole('button', { name: 'Next page' })).toBeDisabled();
    expect(screen.getByText('2,022')).toBeInTheDocument();

    await user.click(within(nav).getByRole('button', { name: 'Previous page' }));
    expect(within(nav).getByText('Page 2 of 3')).toBeInTheDocument();
  });
});
