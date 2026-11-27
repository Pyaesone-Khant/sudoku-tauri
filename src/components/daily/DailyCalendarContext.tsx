import {
  addTransitionType,
  createContext,
  startTransition,
  use,
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
  const requestSeqRef = useRef(0);

  useEffect(() => {
    let active = true;
    const seq = ++requestSeqRef.current;
    setLoading(true);
    void gameActions
      .loadDailyCalendar(today.year, today.month)
      .then((monthData) => {
        if (active && seq === requestSeqRef.current) {
          setCalendar(monthData);
          setSelectedDayNum((prev) =>
            prev > monthData.days.length
              ? monthData.today.day
              : Math.min(Math.max(1, prev), monthData.days.length),
          );
          setLoading(false);
        }
      })
      .catch(() => {
        if (active && seq === requestSeqRef.current) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [gameActions, today.month, today.year]);

  const canGoNextMonth =
    cursor.year < today.year || (cursor.year === today.year && cursor.month < today.month);

  const navigateMonth = useCallback(
    (nextCursor: { year: number; month: number }, direction: 'prev' | 'next') => {
      const seq = ++requestSeqRef.current;
      void gameActions
        .loadDailyCalendar(nextCursor.year, nextCursor.month)
        .then((monthData) => {
          if (seq !== requestSeqRef.current) {
            return;
          }
          startTransition(() => {
            addTransitionType(direction === 'next' ? 'month-next' : 'month-prev');
            setCursor(nextCursor);
            setCalendar(monthData);
            setSelectedDayNum(1);
            setLoading(false);
          });
        })
        .catch(() => {
          if (seq === requestSeqRef.current) {
            setLoading(false);
          }
        });
    },
    [gameActions],
  );

  const goPrevMonth = useCallback(() => {
    const nextCursor =
      cursor.month === 1
        ? { year: cursor.year - 1, month: 12 }
        : { year: cursor.year, month: cursor.month - 1 };
    navigateMonth(nextCursor, 'prev');
  }, [cursor.month, cursor.year, navigateMonth]);

  const goNextMonth = useCallback(() => {
    if (!canGoNextMonth) {
      return;
    }
    const nextCursor =
      cursor.month === 12
        ? { year: cursor.year + 1, month: 1 }
        : { year: cursor.year, month: cursor.month + 1 };
    navigateMonth(nextCursor, 'next');
  }, [canGoNextMonth, cursor.month, cursor.year, navigateMonth]);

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
