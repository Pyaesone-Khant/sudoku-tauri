import {
  createContext,
  use,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  formatIsoDate,
  type DailyCalendarDay,
  type DailyCalendarMonth,
} from '../../api/types';
import { useGame } from '../../context/GameProvider';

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

/** Aggregated monthly Daily Challenge completion counters. */
export interface DailyMonthStats {
  unlockedCount: number;
  solvedCount: number;
  flawlessCount: number;
  nextUnsolvedDay: number | null;
}

/** Read-only state exposed by `DailyCalendarProvider`. */
export interface DailyCalendarStateSlice {
  cursor: { year: number; month: number };
  monthLabel: string;
  calendar: DailyCalendarMonth | null;
  selectedDayNum: number;
  selectedDay: DailyCalendarDay | null;
  monthStats: DailyMonthStats;
  canGoNextMonth: boolean;
}

/** Mutating actions exposed by `DailyCalendarProvider`. */
export interface DailyCalendarActionsSlice {
  selectDay: (day: number) => void;
  goPrevMonth: () => void;
  goNextMonth: () => void;
  playDay: (day: DailyCalendarDay) => void;
}

/** Lifecycle flags exposed by `DailyCalendarProvider`. */
export interface DailyCalendarMetaSlice {
  loading: boolean;
  isBusy: boolean;
}

/** Scoped context contract for Daily Challenge sub-components. */
export interface DailyCalendarContextValue {
  state: DailyCalendarStateSlice;
  actions: DailyCalendarActionsSlice;
  meta: DailyCalendarMetaSlice;
}

const DailyCalendarContext = createContext<DailyCalendarContextValue | null>(null);

/**
 * Provides scoped state, month navigation, and catch-up calculations for the Daily Challenge view.
 * Automatically mounts/unmounts with the Daily tab without leaking global state.
 */
export function DailyCalendarProvider({ children }: { children: ReactNode }) {
  const { state: gameState, actions: gameActions, meta: gameMeta } = useGame();
  const today = gameState.appState?.today ?? { year: 2026, month: 11, day: 19 };

  const [cursor, setCursor] = useState({ year: today.year, month: today.month });
  const [calendar, setCalendar] = useState<DailyCalendarMonth | null>(null);
  const [selectedDayNum, setSelectedDayNum] = useState<number>(today.day);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void gameActions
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
  }, [cursor.month, cursor.year, gameActions]);

  const canGoNextMonth =
    cursor.year < today.year || (cursor.year === today.year && cursor.month < today.month);

  const goPrevMonth = useCallback(() => {
    setSelectedDayNum(1);
    setCursor((prev) =>
      prev.month === 1
        ? { year: prev.year - 1, month: 12 }
        : { year: prev.year, month: prev.month - 1 },
    );
  }, []);

  const goNextMonth = useCallback(() => {
    if (!canGoNextMonth) {
      return;
    }
    setSelectedDayNum(1);
    setCursor((prev) =>
      prev.month === 12
        ? { year: prev.year + 1, month: 1 }
        : { year: prev.year, month: prev.month + 1 },
    );
  }, [canGoNextMonth]);

  const playDay = useCallback(
    (day: DailyCalendarDay) => {
      void gameActions.openDailyChallenge(formatIsoDate(day.date));
    },
    [gameActions],
  );

  const selectedDay: DailyCalendarDay | null = useMemo(() => {
    if (!calendar) {
      return null;
    }
    return calendar.days.find((d) => d.date.day === selectedDayNum) ?? calendar.days[0] ?? null;
  }, [calendar, selectedDayNum]);

  const monthStats: DailyMonthStats = useMemo(() => {
    if (!calendar) {
      return {
        unlockedCount: 0,
        solvedCount: 0,
        flawlessCount: 0,
        nextUnsolvedDay: null,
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
    const nextUnsolvedDay =
      isCurrentMonth && unsolvedDays.includes(calendar.today.day)
        ? calendar.today.day
        : (unsolvedDays[unsolvedDays.length - 1] ?? null);

    return { unlockedCount, solvedCount, flawlessCount, nextUnsolvedDay };
  }, [calendar]);

  const monthLabel = `${MONTH_NAMES[cursor.month - 1] ?? ''} ${cursor.year}`;

  const value = useMemo<DailyCalendarContextValue>(
    () => ({
      state: {
        cursor,
        monthLabel,
        calendar,
        selectedDayNum: selectedDay?.date.day ?? selectedDayNum,
        selectedDay,
        monthStats,
        canGoNextMonth,
      },
      actions: {
        selectDay: setSelectedDayNum,
        goPrevMonth,
        goNextMonth,
        playDay,
      },
      meta: {
        loading: loading || !calendar,
        isBusy: gameMeta.isBusy,
      },
    }),
    [
      calendar,
      canGoNextMonth,
      cursor,
      gameMeta.isBusy,
      goNextMonth,
      goPrevMonth,
      loading,
      monthLabel,
      monthStats,
      playDay,
      selectedDay,
      selectedDayNum,
    ],
  );

  return <DailyCalendarContext value={value}>{children}</DailyCalendarContext>;
}

/** Reads the scoped `{ state, actions, meta }` Daily Challenge context. */
export function useDailyCalendar(): DailyCalendarContextValue {
  const ctx = use(DailyCalendarContext);
  if (!ctx) {
    throw new Error('useDailyCalendar must be used within DailyCalendarProvider');
  }
  return ctx;
}
