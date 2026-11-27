import { Award, Flame } from 'lucide-react';
import { useDailyCalendar } from './DailyCalendarContext';

/**
 * Unified Daily Streak & Monthly Progress overview panel above the selected day inspector.
 * Consumes scoped `DailyCalendarContext` cleanly with zero prop drilling.
 */
export function DailyProgressOverview() {
  const { state, actions } = useDailyCalendar();
  const { calendar, monthStats } = state;

  if (!calendar) {
    return null;
  }

  const completionPct =
    monthStats.unlockedCount > 0
      ? Math.round((monthStats.solvedCount / monthStats.unlockedCount) * 100)
      : 0;

  return (
    <div className="space-y-4 px-1">
      {/* Row 1: Daily Streak */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--hint-pill-bg)] text-[var(--hint-pill-ink)]">
            <Flame className="h-4 w-4" />
          </span>
          <div>
            <div className="text-[13px] font-medium text-[var(--ink-primary)]">Daily Streak</div>
            <div className="text-[11px] text-[var(--ink-secondary)]">Consecutive days</div>
          </div>
        </div>
        <div className="text-right">
          <div className="tabular-nums text-[22px] font-bold leading-none text-[var(--ink-primary)]">
            {calendar.daily_streak_current}
          </div>
          <div className="tabular-nums mt-1 text-[11px] text-[var(--ink-secondary)]">
            Best {calendar.daily_streak_best}
          </div>
        </div>
      </div>

      {/* Row 2: Monthly Progress & Catch-Up Jump */}
      <div className="border-t border-[var(--border-hairline)] pt-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[12px] font-medium text-[var(--ink-primary)]">
            Monthly Progress
          </span>
          <span className="tabular-nums text-[11px] font-medium text-[var(--ink-secondary)]">
            {monthStats.solvedCount} / {monthStats.unlockedCount} solved
          </span>
        </div>

        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
          <div
            className="h-full rounded-full bg-[var(--ink-success)] transition-all duration-300"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] text-[var(--ink-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-[var(--ink-gold)]" />
            <span className="tabular-nums">{monthStats.flawlessCount} Flawless</span>
          </span>
          {monthStats.nextUnsolvedDay !== null ? (
            <button
              type="button"
              onClick={() => {
                if (monthStats.nextUnsolvedDay !== null) {
                  actions.selectDay(monthStats.nextUnsolvedDay);
                }
              }}
              className="rounded-md bg-[var(--cta-tonal-bg)] px-2.5 py-1 text-[11px] font-medium text-[var(--cta-tonal-ink)] transition-colors hover:bg-[var(--cta-tonal-hover)]"
            >
              Next Unsolved
            </button>
          ) : (
            <span className="font-medium text-[var(--ink-success)]">All caught up</span>
          )}
        </div>
      </div>
    </div>
  );
}
