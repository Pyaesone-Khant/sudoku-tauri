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
      <section className="mx-auto flex w-full max-w-[740px] flex-1 items-center justify-center px-4 py-4 sm:px-6 sm:py-6 lg:max-w-[900px] lg:px-8 lg:py-7">
        <div className="grid w-full grid-cols-1 items-start gap-5 min-[680px]:grid-cols-[minmax(0,1fr)_248px] min-[680px]:gap-6 lg:grid-cols-[minmax(0,1fr)_288px] lg:gap-8">
          <DailyMonthGrid />

          <aside className="flex w-full min-w-0 flex-col gap-5">
            <DailyProgressOverview />
            <DailyDayDetailsCard />
          </aside>
        </div>
      </section>
    </DailyCalendarProvider>
  );
}
