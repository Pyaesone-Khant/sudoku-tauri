import { DailyCalendarProvider } from './DailyCalendarContext';
import { DailyDayDetailsCard } from './DailyDayDetailsCard';
import { DailyMonthGrid } from './DailyMonthGrid';
import { DailyProgressOverview } from './DailyProgressOverview';

/**
 * Interactive offline Daily Challenge monthly calendar composed around a scoped
 * React 19 `DailyCalendarProvider` so child panels share state without prop drilling.
 */
export function DailyCalendarView() {
  return (
    <DailyCalendarProvider>
      <section className="flex w-full flex-1 items-center justify-center px-6 py-6">
        <div className="flex items-start justify-center gap-7">
          <DailyMonthGrid />

          <aside className="flex w-[264px] shrink-0 flex-col gap-5">
            <DailyProgressOverview />
            <DailyDayDetailsCard />
          </aside>
        </div>
      </section>
    </DailyCalendarProvider>
  );
}
