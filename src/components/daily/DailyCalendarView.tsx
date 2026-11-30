import { DailyCalendarProvider } from "./DailyCalendarContext";
import { DailyDayDetailsCard } from "./DailyDayDetailsCard";
import { DailyMonthGrid } from "./DailyMonthGrid";
import { DailyProgressOverview } from "./DailyProgressOverview";

/**
 * Interactive offline Daily Challenge monthly calendar composed around a scoped
 * React 19 `DailyCalendarProvider` so child panels share state without prop drilling.
 */
export function DailyCalendarView() {
	return (
		<DailyCalendarProvider>
			<section className="flex flex-1 w-full lg:max-w-5xl mx-auto max-w-md">
				<div className="grid w-full lg:grid-cols-5 lg:gap-8 gap-4 items-center">
					<div className=" lg:col-span-3">
						<DailyMonthGrid />
					</div>

					<aside className="w-full lg:col-span-2 space-y-6">
						<DailyProgressOverview />
						<DailyDayDetailsCard />
					</aside>
				</div>
			</section>
		</DailyCalendarProvider>
	);
}
