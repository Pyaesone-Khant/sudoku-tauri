import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { buildCells, buildGame, createMockClient, emptyAppState } from './test/mockSudokuClient';
import { DARK_THEME, LIGHT_THEME } from './theme/theme';

describe('Settings & Appearance', () => {
  it('applies centralized theme tokens from theme.ts when switching Light and Dark modes', async () => {
    const user = userEvent.setup();
    const client = createMockClient(emptyAppState());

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
    const client = createMockClient(emptyAppState());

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

  it('toggles Play-Rules preferences (Mistake alerts, matching digits, peer highlights) via Settings', async () => {
    const user = userEvent.setup();
    const cells = buildCells();
    cells[1] = { ...cells[1]!, value: 9, is_mistake: true };
    cells[10] = { ...cells[10]!, value: 5 };
    const client = createMockClient(
      emptyAppState({
        current_game: buildGame({ cells, mistakes: 1 }),
        has_in_progress_standard: true,
      }),
    );

    render(<App client={client} />);

    expect(
      await screen.findByRole('button', { name: 'Row 1, Column 2, 9, Mistake' }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Row 1, Column 1, 5, Given' }));
    expect(screen.getByRole('button', { name: 'Row 2, Column 2, 5' }).className).toContain(
      '--cell-same-digit',
    );
    expect(screen.getByRole('button', { name: 'Row 1, Column 3, empty' }).className).toContain(
      '--cell-peer',
    );

    await user.click(screen.getByRole('button', { name: 'Appearance settings' }));
    const settings = await screen.findByRole('dialog', { name: 'Settings' });

    await user.click(within(settings).getByRole('switch', { name: 'Show Mistake alerts' }));
    await user.click(within(settings).getByRole('switch', { name: 'Highlight matching digits' }));
    await user.click(within(settings).getByRole('switch', { name: 'Highlight row, col & box' }));

    const mistCell = screen.getByRole('button', { name: 'Row 1, Column 2, 9' });
    expect(mistCell.className).not.toContain('--cell-mistake-bg');
    expect(screen.getByRole('button', { name: 'Row 2, Column 2, 5' }).className).not.toContain(
      '--cell-same-digit',
    );
    expect(screen.getByRole('button', { name: 'Row 1, Column 3, empty' }).className).not.toContain(
      '--cell-peer',
    );

    await user.click(within(settings).getByRole('switch', { name: 'Show Mistake alerts' }));
    await user.click(within(settings).getByRole('switch', { name: 'Highlight matching digits' }));
    await user.click(within(settings).getByRole('switch', { name: 'Highlight row, col & box' }));
    expect(screen.getByRole('button', { name: 'Row 1, Column 2, 9, Mistake' })).toBeInTheDocument();
  });
});
