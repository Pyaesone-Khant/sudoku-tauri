import { useCallback, useState } from 'react';

/** Multi-cell board selection state and operations. */
export interface BoardSelectionController {
  selectedCells: number[];
  selectedCell: number | null;
  selectCell: (index: number | null) => void;
  toggleSelectCell: (index: number) => void;
  setSelectedCells: (indices: number[]) => void;
}

/**
 * Manages single-cell focus and multi-cell selection (`⌘/⇧+Click` and click-drag) on the 9×9 board.
 */
export function useBoardSelection(): BoardSelectionController {
  const [selectedCells, setSelectedCellsState] = useState<number[]>([]);
  const selectedCell =
    selectedCells.length > 0 ? (selectedCells[selectedCells.length - 1] ?? null) : null;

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

  return {
    selectedCells,
    selectedCell,
    selectCell,
    toggleSelectCell,
    setSelectedCells,
  };
}
