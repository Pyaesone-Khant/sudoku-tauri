import { Award, Check, ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { ViewTransition } from "react";
import { formatDisplayDate } from "../../api/types";
import { useDailyCalendar } from "./DailyCalendarContext";

const WEEKDAY_HEADERS = [
	"Mon",
	"Tue",
	"Wed",
	"Thu",
	"Fri",
	"Sat",
	"Sun",
] as const;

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
	const { cursor, monthLabel, calendar, selectedDayNum, canGoNextMonth } =
		state;

	const days = calendar?.days ?? [];
	const today = calendar?.today ?? {
		year: cursor.year,
		month: cursor.month,
		day: 1,
	};
	const leadingBlanks = firstWeekdayOffset(cursor.year, cursor.month);
	const trailingBlanks = meta.loading
		? 0
		: Math.max(0, 42 - (leadingBlanks + days.length));

	return (
		<div className="w-full rounded-2xl border border-(--border-hairline) bg-(--surface-elevated) p-5">
			<div className="mb-3.5 flex items-center justify-between">
				<h1 className="text-[15px] font-semibold tracking-tight text-(--ink-primary)">
					{monthLabel}
				</h1>
				<div className="flex items-center gap-1">
					<button
						type="button"
						onClick={actions.goPrevMonth}
						aria-label="Previous month"
						className="flex size-7 items-center justify-center rounded-md text-(--ink-secondary) transition-colors hover:bg-(--surface-subtle) hover:text-(--ink-primary)"
					>
						<ChevronLeft className="size-4" />
					</button>
					<button
						type="button"
						disabled={!canGoNextMonth}
						onClick={actions.goNextMonth}
						aria-label="Next month"
						className="flex size-7 items-center justify-center rounded-md text-(--ink-secondary) transition-colors hover:bg-(--surface-subtle) hover:text-(--ink-primary) disabled:opacity-30"
					>
						<ChevronRight className="size-4" />
					</button>
				</div>
			</div>

			<div className="mb-2 grid grid-cols-7 text-center text-[11px] font-medium text-(--ink-secondary)">
				{WEEKDAY_HEADERS.map((day) => (
					<div key={day} className="py-1">
						{day}
					</div>
				))}
			</div>

			{meta.loading ? (
				<div className="flex aspect-square h-100 items-center justify-center text-[12px] text-(--ink-secondary)">
					Loading calendar…
				</div>
			) : (
				<ViewTransition
					key={`${cursor.year}-${cursor.month}`}
					enter={{
						"month-next": "vt-slide-from-right",
						"month-prev": "vt-slide-from-left",
						default: "none",
					}}
					exit={{
						"month-next": "vt-slide-to-left",
						"month-prev": "vt-slide-to-right",
						default: "none",
					}}
					default="none"
				>
					<div
						className="grid grid-cols-7 lg:gap-3 gap-1.5"
						role="grid"
						aria-label="Daily Challenge Calendar"
					>
						{Array.from({ length: leadingBlanks }).map((_, i) => (
							<div key={`blank-${i}`} className="aspect-square" />
						))}

						{days.map((entry) => {
							const isSelected =
								selectedDayNum === entry.date.day;
							const isToday =
								entry.date.year === today.year &&
								entry.date.month === today.month &&
								entry.date.day === today.day;
							const isCompleted =
								entry.state.status === "Completed";
							const isFuture =
								entry.state.status === "FutureLocked";
							const isInProgress =
								entry.state.status === "InProgress";
							const isFlawless =
								entry.state.status === "Completed" &&
								entry.state.record.flawless;

							let cellStyle =
								"bg-(--surface-canvas) text-(--ink-primary) hover:bg-(--surface-subtle)";
							if (isCompleted) {
								cellStyle =
									"bg-(--cell-hint) text-(--ink-success) font-semibold";
							} else if (isFuture) {
								cellStyle =
									"bg-transparent text-(--ink-muted) opacity-55 ring-1";
							} else if (isInProgress) {
								cellStyle =
									"bg-(--accent-soft) text-(--accent) font-semibold";
							}

							return (
								<button
									key={entry.date.day}
									type="button"
									onClick={() =>
										actions.selectDay(entry.date.day)
									}
									aria-label={`${formatDisplayDate(entry.date)}, ${entry.difficulty}, ${entry.state.status}`}
									aria-pressed={isSelected}
									className={`relative flex aspect-square flex-col items-center justify-center rounded-lg lg:text-base text-sm transition-colors gap-2 ${cellStyle} ${
										isSelected
											? "ring-2 ring-(--accent)"
											: isToday
												? "ring-1 ring-(--border-strong)"
												: ""
									}`}
								>
									<span className="tabular-nums leading-none">
										{entry.date.day}
									</span>
									{isCompleted ? (
										isFlawless ? (
											<Award className="lg:size-3.5 size-3 text-(--ink-gold)" />
										) : (
											<Check className="lg:size-3.5 size-3" />
										)
									) : isFuture ? (
										<Lock className="size-2.5" />
									) : isInProgress ? (
										<span className="lg:size-2 size-1.5 aspect-square lg:mt-1 mt-0.5 rounded-full bg-(--accent)" />
									) : null}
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
