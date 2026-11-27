import { Award } from 'lucide-react';
import {
  formatDisplayDate,
  formatSolveTime,
  type CompletedGameRecord,
} from '../../api/types';

interface RecentHistoryTableProps {
  records: readonly CompletedGameRecord[];
}

/**
 * Unboxed Recent History table displaying completed Standard, Daily, and Imported Games.
 */
export function RecentHistoryTable({ records }: RecentHistoryTableProps) {
  return (
    <div className="flex-1 px-1">
      <h2 className="text-[14px] font-semibold tracking-tight text-[var(--ink-primary)]">
        Recent History
      </h2>

      {records.length === 0 ? (
        <p className="mt-4 text-[12px] text-[var(--ink-secondary)]">
          Complete your first Puzzle to see your Final Scores and Solve Times here.
        </p>
      ) : (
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
              {records.map((record) => (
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
      )}
    </div>
  );
}
