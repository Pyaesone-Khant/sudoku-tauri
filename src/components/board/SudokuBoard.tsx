import { useCallback, useEffect, useMemo, useRef, type MouseEvent } from 'react';
import { Play } from 'lucide-react';
import type { CandidateHighlight } from '../../api/types';
import { useGame } from '../../context/GameProvider';
import { usePreferences } from '../../context/PreferencesProvider';
import { CTA_PRIMARY } from '../ui/cta';
import { BoardCell } from './BoardCell';

function groupCandidatesByCell(
  list: CandidateHighlight[] | undefined,
): Map<number, ReadonlySet<number>> {
  const map = new Map<number, Set<number>>();
  if (!list) {
    return map;
  }
  for (const item of list) {
    let set = map.get(item.cell);
    if (!set) {
      set = new Set<number>();
      map.set(item.cell, set);
    }
    set.add(item.digit);
  }
  return map;
}

/**
 * 9x9 Sudoku board with crisp 3x3 box boundaries, multi-cell selection,
 * Smart Hint candidate highlights, and frosted Pause veil.
 */
export function SudokuBoard() {
  const { state, actions } = useGame();
  const { highlightPeers, highlightSameDigit, showMistakeAlerts } = usePreferences();
  const { game, selectedCell, selectedCells, celebratingCells } = state;

  const isDraggingRef = useRef(false);
  const didDragRef = useRef(false);
  const draggedCellsRef = useRef<number[]>([]);

  useEffect(() => {
    const endDrag = () => {
      isDraggingRef.current = false;
    };
    window.addEventListener('mouseup', endDrag);
    return () => window.removeEventListener('mouseup', endDrag);
  }, []);

  const selectedSet = useMemo(() => new Set(selectedCells), [selectedCells]);

  const hintHighlightSet = useMemo(() => {
    const set = new Set<number>();
    const hint = game?.active_hint;
    if (hint?.kind === 'PlaceDigit') {
      for (const idx of hint.highlight_cells) {
        set.add(idx);
      }
    }
    return set;
  }, [game?.active_hint]);

  const hintFocusMap = useMemo(() => {
    const hint = game?.active_hint;
    return hint?.kind === 'PlaceDigit' ? groupCandidatesByCell(hint.focus_candidates) : new Map();
  }, [game?.active_hint]);

  const hintElimMap = useMemo(() => {
    const hint = game?.active_hint;
    return hint?.kind === 'PlaceDigit'
      ? groupCandidatesByCell(hint.eliminate_candidates)
      : new Map();
  }, [game?.active_hint]);

  const handleCellMouseDown = useCallback(
    (index: number, event: MouseEvent<HTMLButtonElement>) => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey) {
        isDraggingRef.current = false;
        return;
      }
      isDraggingRef.current = true;
      didDragRef.current = false;
      draggedCellsRef.current = [index];
    },
    [],
  );

  const handleCellMouseEnter = useCallback(
    (index: number) => {
      if (!isDraggingRef.current) {
        return;
      }
      if (!draggedCellsRef.current.includes(index)) {
        draggedCellsRef.current = [...draggedCellsRef.current, index];
        didDragRef.current = true;
        actions.setSelectedCells(draggedCellsRef.current);
      }
    },
    [actions],
  );

  const handleCellClick = useCallback(
    (index: number, event: MouseEvent<HTMLButtonElement>) => {
      if (didDragRef.current) {
        didDragRef.current = false;
        return;
      }
      if (event.metaKey || event.ctrlKey || event.shiftKey) {
        actions.toggleSelectCell(index);
      } else {
        actions.selectCell(index);
      }
    },
    [actions],
  );

  if (!game) {
    return null;
  }

  const isPaused = game.status === 'Paused';
  const singleMode = selectedCells.length <= 1;
  const selectedRow = singleMode && selectedCell !== null ? Math.floor(selectedCell / 9) : -1;
  const selectedCol = singleMode && selectedCell !== null ? selectedCell % 9 : -1;
  const selectedBox =
    singleMode && selectedCell !== null
      ? Math.floor(selectedRow / 3) * 3 + Math.floor(selectedCol / 3)
      : -1;
  const selectedDigit =
    singleMode && selectedCell !== null ? (game.cells[selectedCell]?.value ?? null) : null;
  const hintTargetCell = game.active_hint ? game.active_hint.cell : -1;

  return (
    <div className="relative aspect-square w-full max-w-[420px] shrink-0 overflow-hidden rounded-xl border-2 border-[var(--border-strong)] bg-[var(--surface-elevated)] min-[680px]:w-[clamp(300px,min(540px,calc(100vh-136px),calc(100vw-348px)),540px)] min-[680px]:max-w-none">
      <div
        role="grid"
        aria-label="Sudoku board"
        className="grid h-full w-full grid-cols-9 grid-rows-9"
      >
        {game.cells.map((cell) => {
          const r = Math.floor(cell.index / 9);
          const c = cell.index % 9;
          const b = Math.floor(r / 3) * 3 + Math.floor(c / 3);
          const isSelected = selectedSet.has(cell.index);
          const isPeer =
            highlightPeers &&
            !isSelected &&
            singleMode &&
            selectedCell !== null &&
            (r === selectedRow || c === selectedCol || b === selectedBox);
          const isSameDigit =
            highlightSameDigit &&
            !isSelected &&
            singleMode &&
            selectedDigit !== null &&
            cell.value === selectedDigit;

          return (
            <BoardCell
              key={cell.index}
              cell={cell}
              isSelected={isSelected}
              isPeer={isPeer}
              isSameDigit={isSameDigit}
              showMistake={showMistakeAlerts}
              isHintTarget={cell.index === hintTargetCell}
              isHintHighlight={hintHighlightSet.has(cell.index)}
              hintFocusDigits={hintFocusMap.get(cell.index)}
              hintElimDigits={hintElimMap.get(cell.index)}
              isCelebrating={!isPaused && celebratingCells.has(cell.index)}
              isObscured={isPaused}
              onCellClick={handleCellClick}
              onCellMouseDown={handleCellMouseDown}
              onCellMouseEnter={handleCellMouseEnter}
            />
          );
        })}
      </div>

      {isPaused ? (
        <div
          role="dialog"
          aria-label="Game paused"
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-[var(--surface-elevated)]/92 backdrop-blur-md"
        >
          <p className="text-[15px] font-semibold text-[var(--ink-primary)]">Paused</p>
          <p className="text-[12px] text-[var(--ink-secondary)]">
            Board hidden while Solve Time is paused.
          </p>
          <button
            type="button"
            onClick={() => void actions.resumeGame()}
            className={`mt-1 px-5 ${CTA_PRIMARY}`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            Resume
          </button>
        </div>
      ) : null}
    </div>
  );
}
