import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { App } from './App';
import { createMockClient, emptyAppState } from './test/mockSudokuClient';

describe('Stats View', () => {
  it('switches Difficulty tabs on the Stats view and displays Win Streak, Daily Streak, and Recent History', async () => {
    const user = userEvent.setup();
    const client = createMockClient(emptyAppState());

    render(<App client={client} />);
    await user.click(screen.getByRole('button', { name: 'Stats' }));

    expect(await screen.findByText('Win Streak')).toBeInTheDocument();
    expect(screen.getByText('Daily Streak')).toBeInTheDocument();
    expect(screen.getByText('2,600')).toBeInTheDocument();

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
});
