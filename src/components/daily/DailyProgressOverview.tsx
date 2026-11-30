import { Award, Flame } from "lucide-react";
import { useDailyCalendar } from "./DailyCalendarContext";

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
			? Math.round(
					(monthStats.solvedCount / monthStats.unlockedCount) * 100,
				)
			: 0;

	return (
		<div className="space-y-4 px-1">
			{/* Row 1: Daily Streak */}
			<div className="flex items-center justify-between gap-3">
				<div className="flex items-center gap-3">
					<span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-(--hint-pill-bg) text-(--hint-pill-ink)">
						<Flame className="size-6" />
					</span>
					<div>
						<div className="text-lg font-medium text-(--ink-primary)">
							Daily Streak
						</div>
						<div className="text-xs text-(--ink-secondary)">
							Consecutive days
						</div>
					</div>
				</div>
				<div className="text-right">
					<div className="tabular-nums text-lg font-bold leading-none text-(--ink-primary)">
						{calendar.daily_streak_current}
					</div>
					<div className="tabular-nums mt-1 text-xs text-(--ink-secondary)">
						Best {calendar.daily_streak_best}
					</div>
				</div>
			</div>

			{/* Row 2: Monthly Progress & Catch-Up Jump */}
			<div className="border-t border-(--border-hairline) pt-4">
				<div className="flex items-baseline justify-between gap-2">
					<span className="text-xs font-medium text-(--ink-primary)">
						Monthly Progress
					</span>
					<span className="tabular-nums text-xs font-medium text-(--ink-secondary)">
						{monthStats.solvedCount} / {monthStats.unlockedCount}{" "}
						solved
					</span>
				</div>

				<div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-(--surface-subtle)">
					<div
						className="h-full rounded-full bg-(--ink-success) transition-all duration-300"
						style={{ width: `${completionPct}%` }}
					/>
				</div>

				<div className="mt-2.5 flex items-center justify-between gap-2 text-xs text-(--ink-secondary)">
					<span className="inline-flex items-center gap-1.5">
						<Award className="size-3.5 text-(--ink-gold)" />
						<span className="tabular-nums">
							{monthStats.flawlessCount} Flawless
						</span>
					</span>
					{monthStats.nextUnsolvedDay !== null ? (
						<button
							type="button"
							onClick={() => {
								if (monthStats.nextUnsolvedDay !== null) {
									actions.selectDay(
										monthStats.nextUnsolvedDay,
									);
								}
							}}
							className="rounded-md bg-(--cta-tonal-bg) px-2.5 py-1 text-xs font-medium text-(--cta-tonal-ink) transition-colors hover:bg-(--cta-tonal-hover)"
						>
							Next Unsolved
						</button>
					) : (
						<span className="font-medium text-(--ink-success)">
							All caught up
						</span>
					)}
				</div>
			</div>
		</div>
	);
}
