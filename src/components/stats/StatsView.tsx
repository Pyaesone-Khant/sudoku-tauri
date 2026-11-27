import { startTransition, useEffect, useState, ViewTransition } from 'react';
import {
  DIFFICULTIES,
  formatSolveTime,
  type Difficulty,
  type StatsSummary,
} from '../../api/types';
import { useGame } from '../../context/GameProvider';
import { DifficultyTrendChart } from './DifficultyTrendChart';
import { RecentHistoryTable } from './RecentHistoryTable';
import { StreakLedgerStrip } from './StreakLedgerStrip';

/**
 * Unified Performance Ledger combining streaks, per-Difficulty metrics,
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
    <section className="mx-auto flex w-full max-w-[740px] flex-1 flex-col px-4 py-4 sm:px-6 sm:py-6 lg:max-w-[1080px] lg:px-8 lg:py-7">
      <div className="grid w-full grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-8">
        <div className="min-w-0 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)]">
          <StreakLedgerStrip
            winStreakCurrent={stats.win_streak_current}
            winStreakBest={stats.win_streak_best}
            dailyStreakCurrent={stats.daily_streak_current}
            dailyStreakBest={stats.daily_streak_best}
          />

          <div className="p-4 sm:p-5">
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
                <div className="grid grid-cols-3 gap-y-4 sm:grid-cols-6 sm:divide-x sm:divide-[var(--border-hairline)] lg:grid-cols-3 lg:divide-x-0">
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

        <RecentHistoryTable records={stats.recent_history} />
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
