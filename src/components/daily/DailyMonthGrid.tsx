import { ViewTransition } from 'react';
import { Award, Check, ChevronLeft, ChevronRight, Lock } from 'lucide-react';
import { formatDisplayDate } from '../../api/types';
import { useDailyCalendar } from './DailyCalendarContext';

const WEEKDAY_HEADERS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

/** Computes Monday-first weekday offset (0 = Mon .. 6 = Sun) for the 1st of a month. */
function firstWeekdayOffset(year: number, month: number): number {
  const jsDay = new Date(year, month - 1, 1).getDay();
  return (jsDay + 6) % 7;
}

/**
 * Monthly 7-column Daily Challenge calendar grid consuming scoped `DailyCalendarContext`.
 */
export function DailyMonthGrid() {
  const { state, actions, meta } = useDailyCalendar();
  const { cursor, monthLabel, calendar, selectedDayNum, canGoNextMonth } = state;

  const days = calendar?.days ?? [];
  const today = calendar?.today ?? { year: cursor.year, month: cursor.month, day: 1 };
  const leadingBlanks = firstWeekdayOffset(cursor.year, cursor.month);
  const trailingBlanks = meta.loading ? 0 : Math.max(0, 42 - (leadingBlanks + days.length));

  return (
    <div className="w-full min-w-0 rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-4 sm:p-5">
      <div className="mb-3.5 flex items-center justify-between">
        <h1 className="text-[15px] font-semibold tracking-tight text-[var(--ink-primary)]">
          {monthLabel}
        </h1>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={actions.goPrevMonth}
            aria-label="Previous month"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            disabled={!canGoNextMonth}
            onClick={actions.goNextMonth}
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

      {meta.loading ? (
        <div className="flex h-[324px] items-center justify-center text-[12px] text-[var(--ink-secondary)]">
          Loading calendar…
        </div>
      ) : (
        <ViewTransition
          key={`${cursor.year}-${cursor.month}`}
          enter={{
            'month-next': 'vt-slide-from-right',
            'month-prev': 'vt-slide-from-left',
            default: 'none',
          }}
          exit={{
            'month-next': 'vt-slide-to-left',
            'month-prev': 'vt-slide-to-right',
            default: 'none',
          }}
          default="none"
        >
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
                  onClick={() => actions.selectDay(entry.date.day)}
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
        </ViewTransition>
      )}
    </div>
  );
}
