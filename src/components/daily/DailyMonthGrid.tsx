import { Award, Check, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { formatDisplayDate, type DailyCalendarDay, type DailyDate } from '../../api/types';

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** Computes Monday-first weekday offset (0 = Mon .. 6 = Sun) for the 1st of a month. */
function firstWeekdayOffset(year: number, month: number): number {
  const jsDay = new Date(year, month - 1, 1).getDay();
  return (jsDay + 6) % 7;
}

interface DailyMonthGridProps {
  year: number;
  month: number;
  monthLabel: string;
  days: readonly DailyCalendarDay[];
  today: DailyDate;
  selectedDayNum: number;
  loading: boolean;
  canGoNextMonth: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onSelectDay: (day: number) => void;
}

/**
 * Monthly 7-column Daily Challenge calendar grid with month navigation and completion badges.
 */
export function DailyMonthGrid({
  year,
  month,
  monthLabel,
  days,
  today,
  selectedDayNum,
  loading,
  canGoNextMonth,
  onPrevMonth,
  onNextMonth,
  onSelectDay,
}: DailyMonthGridProps) {
  const leadingBlanks = firstWeekdayOffset(year, month);
  const trailingBlanks = loading ? 0 : Math.max(0, 42 - (leadingBlanks + days.length));

  return (
    <div className="w-[410px] shrink-0 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 shadow-xs">
      <div className="mb-3.5 flex items-center justify-between">
        <h1 className="text-[15px] font-semibold tracking-tight text-[var(--ink-primary)]">
          {monthLabel}
        </h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onPrevMonth}
            aria-label="Previous month"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!canGoNextMonth}
            onClick={onNextMonth}
            aria-label="Next month"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)] disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="mb-2 grid grid-cols-7 text-center text-[11px] font-medium text-[var(--ink-secondary)]">
        {WEEKDAY_HEADERS.map((day) => (
          <div key={day} className="py-1">
            {day}
          </div>
        ))}
      </div>

      {loading ? (
        <div className="flex h-[324px] items-center justify-center text-[12px] text-[var(--ink-secondary)]">
          Loading calendar…
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1.5" role="grid" aria-label="Daily Challenge Calendar">
          {Array.from({ length: leadingBlanks }).map((_, i) => (
            <div key={`blank-${i}`} className="aspect-square" />
          ))}

          {days.map((entry) => {
            const isSelected = selectedDayNum === entry.date.day;
            const isToday =
              entry.date.year === today.year &&
              entry.date.month === today.month &&
              entry.date.day === today.day;
            const isCompleted = entry.state.status === 'Completed';
            const isFuture = entry.state.status === 'FutureLocked';
            const isInProgress = entry.state.status === 'InProgress';
            const isFlawless =
              entry.state.status === 'Completed' && entry.state.record.flawless;

            let cellStyle =
              'bg-[var(--surface-canvas)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]';
            if (isCompleted) {
              cellStyle = 'bg-[var(--cell-hint)] text-[var(--ink-success)] font-semibold';
            } else if (isFuture) {
              cellStyle = 'bg-transparent text-[var(--ink-muted)] opacity-55';
            } else if (isInProgress) {
              cellStyle = 'bg-[var(--accent-soft)] text-[var(--accent)] font-semibold';
            }

            return (
              <button
                key={entry.date.day}
                type="button"
                onClick={() => onSelectDay(entry.date.day)}
                aria-label={`${formatDisplayDate(entry.date)}, ${entry.difficulty}, ${entry.state.status}`}
                aria-pressed={isSelected}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-lg text-[12px] transition-colors ${cellStyle} ${
                  isSelected
                    ? 'ring-2 ring-[var(--accent)]'
                    : isToday
                      ? 'ring-1 ring-[var(--border-strong)]'
                      : ''
                }`}
              >
                <span className="tabular-nums leading-none">{entry.date.day}</span>
                <span className="mt-1 flex h-2.5 items-center justify-center">
                  {isCompleted ? (
                    isFlawless ? (
                      <Award className="h-2.5 w-2.5 text-[var(--ink-gold)]" />
                    ) : (
                      <Check className="h-2.5 w-2.5" />
                    )
                  ) : isFuture ? (
                    <Lock className="h-2 w-2" />
                  ) : isInProgress ? (
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                  ) : null}
                </span>
              </button>
            );
          })}

          {Array.from({ length: trailingBlanks }).map((_, i) => (
            <div key={`trail-${i}`} className="aspect-square" />
          ))}
        </div>
      )}
    </div>
  );
}
