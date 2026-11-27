import type { CellSnapshot, GameSnapshot } from '../api/types';

/** Shared immutable empty set used when no board cells are celebrating. */
export const EMPTY_CELL_SET: ReadonlySet<number> = new Set();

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

/** Result of comparing two consecutive snapshots for newly completed digits or units. */
export interface CelebrationDiff {
  digit: number | null;
  cells: ReadonlySet<number>;
}

/**
 * Detects whether a move just completed all 9 occurrences of a digit or finished
 * any row, column, or 3×3 box compared to the prior snapshot.
 */
export function detectCelebration(
  prevGame: GameSnapshot | null,
  nextGame: GameSnapshot | null,
): CelebrationDiff {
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

/** Returns true if a Game has recorded any progress (moves, Notes, Mistakes, Hints, or Solve Time). */
export function hasGameProgress(game: GameSnapshot): boolean {
  if (game.mistakes > 0 || game.hints_used > 0 || game.solve_time_secs > 0) {
    return true;
  }
  return game.cells.some((c) => !c.is_given && (c.value !== null || c.notes.length > 0));
}
