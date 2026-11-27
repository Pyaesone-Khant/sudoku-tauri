import { useState } from 'react';
import { Award, ChevronLeft, ChevronRight } from 'lucide-react';
import {
  formatDisplayDate,
  formatSolveTime,
  type CompletedGameRecord,
} from '../../api/types';

const PAGE_SIZE = 10;

interface RecentHistoryTableProps {
  records: readonly CompletedGameRecord[];
}

/**
 * Unboxed Recent History table displaying completed Standard, Daily, and Imported Games,
 * paginated at 10 items per page when more than one page exists.
 */
export function RecentHistoryTable({ records }: RecentHistoryTableProps) {
  const [page, setPage] = useState(1);

  const totalPages = Math.max(1, Math.ceil(records.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageRecords = records.slice(startIdx, startIdx + PAGE_SIZE);
  const rangeStart = startIdx + 1;
  const rangeEnd = Math.min(startIdx + PAGE_SIZE, records.length);

  return (
    <div className="min-w-0 flex-1 px-1 lg:pt-1">
      <h2 className="text-[14px] font-semibold tracking-tight text-[var(--ink-primary)]">
        Recent History
      </h2>

      {records.length === 0 ? (
        <p className="mt-4 text-[12px] text-[var(--ink-secondary)]">
          Complete your first Puzzle to see your Final Scores and Solve Times here.
        </p>
      ) : (
        <>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--border-hairline)] text-[11px] font-medium text-[var(--ink-secondary)]">
                  <th className="pb-2.5 font-medium">Game</th>
                  <th className="pb-2.5 font-medium">Difficulty</th>
                  <th className="pb-2.5 text-right font-medium">Solve Time</th>
                  <th className="pb-2.5 text-right font-medium">Mistakes</th>
                  <th className="pb-2.5 text-right font-medium">Hints</th>
                  <th className="pb-2.5 text-right font-medium">Final Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-hairline)]">
                {pageRecords.map((record) => (
                  <tr key={record.id} className="text-[var(--ink-primary)]">
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        {record.kind.type === 'Daily' ? (
                          <span className="inline-flex items-baseline gap-1.5">
                            <span className="font-medium">Daily</span>
                            <span className="text-[11px] text-[var(--ink-secondary)]">
                              {formatDisplayDate(record.kind.date)}
                            </span>
                          </span>
                        ) : (
                          <span className="font-medium">
                            {record.kind.type === 'Imported' ? 'Imported' : 'Standard'}
                          </span>
                        )}
                        {record.flawless ? (
                          <Award
                            aria-label="Flawless Solve"
                            className="h-3.5 w-3.5 text-[var(--ink-gold)]"
                          />
                        ) : null}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 text-[var(--ink-secondary)]">{record.difficulty}</td>
                    <td className="tabular-nums py-2.5 pr-3 text-right">
                      {formatSolveTime(record.solve_time_secs)}
                    </td>
                    <td className="tabular-nums py-2.5 pr-3 text-right">{record.mistakes}</td>
                    <td className="tabular-nums py-2.5 pr-3 text-right">{record.hints_used}</td>
                    <td className="tabular-nums py-2.5 text-right font-semibold">
                      {record.score.final_score.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 ? (
            <nav
              aria-label="Recent History pagination"
              className="mt-3 flex items-center justify-between border-t border-[var(--border-hairline)] pt-3 text-[11px] text-[var(--ink-secondary)]"
            >
              <span className="tabular-nums">
                Showing {rangeStart}–{rangeEnd} of {records.length}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous page"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, Math.min(p, totalPages) - 1))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="tabular-nums min-w-[74px] text-center font-medium text-[var(--ink-primary)]">
                  Page {safePage} of {totalPages}
                </span>
                <button
                  type="button"
                  aria-label="Next page"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </nav>
          ) : null}
        </>
      )}
    </div>
  );
}
