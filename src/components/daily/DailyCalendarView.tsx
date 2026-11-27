import { useEffect, useMemo, useState } from 'react';
import type { DailyCalendarDay, DailyCalendarMonth } from '../../api/types';
import { useGame } from '../../context/GameProvider';
import { DailyDayDetailsCard } from './DailyDayDetailsCard';
import { DailyMonthGrid } from './DailyMonthGrid';
import { DailyProgressOverview } from './DailyProgressOverview';

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/**
 * Interactive offline Daily Challenge monthly calendar orchestrating month navigation,
 * progress overview, catch-up selection, and day details.
 */
export function DailyCalendarView() {
  const { state, actions, meta } = useGame();
  const today = state.appState?.today ?? { year: 2026, month: 11, day: 19 };

  const [cursor, setCursor] = useState({ year: today.year, month: today.month });
  const [calendar, setCalendar] = useState<DailyCalendarMonth | null>(null);
  const [selectedDayNum, setSelectedDayNum] = useState<number>(today.day);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void actions
      .loadDailyCalendar(cursor.year, cursor.month)
      .then((monthData) => {
        if (active) {
          setCalendar(monthData);
          const isCurrentMonth =
            cursor.year === monthData.today.year && cursor.month === monthData.today.month;
          setSelectedDayNum((prev) => {
            if (isCurrentMonth && prev > monthData.days.length) {
              return monthData.today.day;
            }
            return Math.min(Math.max(1, prev), monthData.days.length);
          });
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
  }, [actions, cursor.month, cursor.year]);

  const canGoNextMonth =
    cursor.year < today.year || (cursor.year === today.year && cursor.month < today.month);

  const goPrevMonth = () => {
    setSelectedDayNum(1);
    setCursor((prev) =>
      prev.month === 1
        ? { year: prev.year - 1, month: 12 }
        : { year: prev.year, month: prev.month - 1 },
    );
  };

  const goNextMonth = () => {
    if (!canGoNextMonth) {
      return;
    }
    setSelectedDayNum(1);
    setCursor((prev) =>
      prev.month === 12
        ? { year: prev.year + 1, month: 1 }
        : { year: prev.year, month: prev.month + 1 },
    );
  };

  const selectedDay: DailyCalendarDay | null = useMemo(() => {
    if (!calendar) {
      return null;
    }
    return calendar.days.find((d) => d.date.day === selectedDayNum) ?? calendar.days[0] ?? null;
  }, [calendar, selectedDayNum]);

  const monthStats = useMemo(() => {
    if (!calendar) {
      return {
        unlockedCount: 0,
        solvedCount: 0,
        flawlessCount: 0,
        nextUnsolved: null as number | null,
      };
    }
    let unlockedCount = 0;
    let solvedCount = 0;
    let flawlessCount = 0;
    const unsolvedDays: number[] = [];

    for (const entry of calendar.days) {
      if (entry.state.status === 'FutureLocked') {
        continue;
      }
      unlockedCount += 1;
      if (entry.state.status === 'Completed') {
        solvedCount += 1;
        if (entry.state.record.flawless) {
          flawlessCount += 1;
        }
      } else {
        unsolvedDays.push(entry.date.day);
      }
    }

    const isCurrentMonth =
      calendar.year === calendar.today.year && calendar.month === calendar.today.month;
    const nextUnsolved =
      isCurrentMonth && unsolvedDays.includes(calendar.today.day)
        ? calendar.today.day
        : (unsolvedDays[unsolvedDays.length - 1] ?? null);

    return { unlockedCount, solvedCount, flawlessCount, nextUnsolved };
  }, [calendar]);

  const monthLabel = `${MONTH_NAMES[cursor.month - 1] ?? ''} ${cursor.year}`;

  return (
    <section className="flex w-full flex-1 items-center justify-center px-6 py-6">
      <div className="flex items-start justify-center gap-7">
        <DailyMonthGrid
          year={cursor.year}
          month={cursor.month}
          monthLabel={monthLabel}
          days={calendar?.days ?? []}
          today={calendar?.today ?? today}
          selectedDayNum={selectedDay?.date.day ?? selectedDayNum}
          loading={loading || !calendar}
          canGoNextMonth={canGoNextMonth}
          onPrevMonth={goPrevMonth}
          onNextMonth={goNextMonth}
          onSelectDay={setSelectedDayNum}
        />

        <aside className="flex w-[264px] shrink-0 flex-col gap-5">
          {calendar ? (
            <DailyProgressOverview
              streakCurrent={calendar.daily_streak_current}
              streakBest={calendar.daily_streak_best}
              solvedCount={monthStats.solvedCount}
              unlockedCount={monthStats.unlockedCount}
              flawlessCount={monthStats.flawlessCount}
              nextUnsolvedDay={monthStats.nextUnsolved}
              onJumpToNextUnsolved={setSelectedDayNum}
            />
          ) : null}

          {selectedDay ? (
            <DailyDayDetailsCard
              day={selectedDay}
              isBusy={meta.isBusy}
              onPlayDaily={(isoDate) => void actions.openDailyChallenge(isoDate)}
            />
          ) : null}
        </aside>
      </div>
    </section>
  );
}
