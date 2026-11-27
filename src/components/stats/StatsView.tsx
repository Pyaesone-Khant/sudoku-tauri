import { startTransition, useEffect, useState, ViewTransition } from 'react';
import { Award, Flame, Trophy } from 'lucide-react';
import {
  DIFFICULTIES,
  formatDisplayDate,
  formatSolveTime,
  type Difficulty,
  type StatsSummary,
} from '../../api/types';
import { useGame } from '../../context/GameProvider';
import { DifficultyTrendChart } from './DifficultyTrendChart';

/**
 * Unified Performance Ledger combining Win Streak, Daily Streak, per-Difficulty metrics,
 * trend visualization, and an unboxed Recent History table.
 */
export function StatsView() {
  const { actions } = useGame();
  const [selectedDifficulty, setSelectedDifficulty] = useState<Difficulty>('Easy');
  const [stats, setStats] = useState<StatsSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void actions
      .loadStats()
      .then((data) => {
        if (active) {
          setStats(data);
          setLoading(false);
        }
      })
      .catch(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [actions]);

  if (loading || !stats) {
    return (
      <div className="flex flex-1 items-center justify-center text-[13px] text-[var(--ink-secondary)]">
        Loading statistics…
      </div>
    );
  }

  const activeDiffStats = stats.by_difficulty.find((d) => d.difficulty === selectedDifficulty) ?? {
    difficulty: selectedDifficulty,
    games_completed: 0,
    games_abandoned: 0,
    best_score: null,
    avg_score: null,
    best_time_secs: null,
    avg_time_secs: null,
    flawless_solves: 0,
  };

  return (
    <section className="mx-auto flex w-full max-w-[740px] flex-1 flex-col gap-6 px-6 py-6">
      {/* Unified Performance Ledger (Streaks + Difficulty Metrics + Trend) */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)]">
        {/* Top Streak Strip */}
        <div className="grid grid-cols-2 divide-x divide-[var(--border-hairline)] border-b border-[var(--border-hairline)]">
          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--cta-tonal-bg)] text-[var(--cta-tonal-ink)]">
                <Trophy className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[12px] font-medium text-[var(--ink-primary)]">Win Streak</div>
                <div className="text-[11px] text-[var(--ink-secondary)]">Standard Games</div>
              </div>
            </div>
            <div className="text-right">
              <div className="tabular-nums text-[22px] font-bold leading-none text-[var(--ink-primary)]">
                {stats.win_streak_current}
              </div>
              <div className="tabular-nums mt-1 text-[11px] text-[var(--ink-secondary)]">
                Best {stats.win_streak_best}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--hint-pill-bg)] text-[var(--hint-pill-ink)]">
                <Flame className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[12px] font-medium text-[var(--ink-primary)]">
                  Daily Streak
                </div>
                <div className="text-[11px] text-[var(--ink-secondary)]">Daily Challenges</div>
              </div>
            </div>
            <div className="text-right">
              <div className="tabular-nums text-[22px] font-bold leading-none text-[var(--ink-primary)]">
                {stats.daily_streak_current}
              </div>
              <div className="tabular-nums mt-1 text-[11px] text-[var(--ink-secondary)]">
                Best {stats.daily_streak_best}
              </div>
            </div>
          </div>
        </div>

        {/* Per-Difficulty Metrics & Trend */}
        <div className="p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-4">
            <h1 className="text-[14px] font-semibold tracking-tight text-[var(--ink-primary)]">
              Performance by Difficulty
            </h1>
            <div
              role="tablist"
              aria-label="Difficulty statistics"
              className="flex items-center rounded-lg bg-[var(--surface-subtle)] p-0.5"
            >
              {DIFFICULTIES.map((diff) => {
                const selected = diff === selectedDifficulty;
                return (
                  <button
                    key={diff}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => startTransition(() => setSelectedDifficulty(diff))}
                    className={`rounded-md px-3 py-1 text-[12px] font-medium transition-colors ${
                      selected
                        ? 'bg-[var(--surface-elevated)] text-[var(--ink-primary)]'
                        : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {diff}
                  </button>
                );
              })}
            </div>
          </div>

          <ViewTransition
            key={selectedDifficulty}
            enter="vt-fade-in"
            exit="vt-fade-out"
            default="none"
          >
            <div>
              <div className="grid grid-cols-3 gap-y-3 sm:grid-cols-6 sm:divide-x sm:divide-[var(--border-hairline)]">
                <MetricCell label="Completed" value={String(activeDiffStats.games_completed)} />
                <MetricCell label="Flawless Solves" value={String(activeDiffStats.flawless_solves)} />
                <MetricCell
                  label="Best Score"
                  value={
                    activeDiffStats.best_score !== null
                      ? activeDiffStats.best_score.toLocaleString()
                      : '—'
                  }
                />
                <MetricCell
                  label="Avg Score"
                  value={
                    activeDiffStats.avg_score !== null
                      ? activeDiffStats.avg_score.toLocaleString()
                      : '—'
                  }
                />
                <MetricCell
                  label="Best Time"
                  value={
                    activeDiffStats.best_time_secs !== null
                      ? formatSolveTime(activeDiffStats.best_time_secs)
                      : '—'
                  }
                />
                <MetricCell
                  label="Avg Time"
                  value={
                    activeDiffStats.avg_time_secs !== null
                      ? formatSolveTime(activeDiffStats.avg_time_secs)
                      : '—'
                  }
                />
              </div>

              {activeDiffStats.recent_trend && activeDiffStats.recent_trend.length > 0 ? (
                <DifficultyTrendChart
                  difficulty={selectedDifficulty}
                  points={activeDiffStats.recent_trend}
                />
              ) : null}
            </div>
          </ViewTransition>
        </div>
      </div>

      {/* Unboxed Recent History Table directly on canvas */}
      <div className="flex-1 px-1">
        <h2 className="text-[14px] font-semibold tracking-tight text-[var(--ink-primary)]">
          Recent History
        </h2>

        {stats.recent_history.length === 0 ? (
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
                {stats.recent_history.map((record) => (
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
    </section>
  );
}

function MetricCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-2 text-center">
      <div className="tabular-nums text-[17px] font-semibold leading-tight text-[var(--ink-primary)]">
        {value}
      </div>
      <div className="mt-1 text-[11px] text-[var(--ink-secondary)]">{label}</div>
    </div>
  );
}
