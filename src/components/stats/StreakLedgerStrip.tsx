import { Flame, Trophy } from "lucide-react";

interface StreakLedgerStripProps {
	winStreakCurrent: number;
	winStreakBest: number;
	dailyStreakCurrent: number;
	dailyStreakBest: number;
}

/**
 * Top two-column Win Streak and Daily Streak strip inside the Stats Performance Ledger.
 */
export function StreakLedgerStrip({
	winStreakCurrent,
	winStreakBest,
	dailyStreakCurrent,
	dailyStreakBest,
}: StreakLedgerStripProps) {
	return (
		<div className="grid grid-cols-2 divide-x divide-(--border-hairline) border-b border-(--border-hairline)">
			<div className="flex items-center justify-between px-5 py-4">
				<div className="flex items-center gap-3">
					<span className="flex size-12 items-center justify-center rounded-lg bg-(--cta-tonal-bg) text-(--cta-tonal-ink)">
						<Trophy className="size-6" />
					</span>
					<div>
						<div className="text-sm font-medium text-(--ink-primary)">
							Win Streak
						</div>
						<div className="text-xs text-(--ink-secondary)">
							Standard Games
						</div>
					</div>
				</div>
				<div className="text-right">
					<div className="tabular-nums text-[22px] font-bold leading-none text-(--ink-primary)">
						{winStreakCurrent}
					</div>
					<div className="tabular-nums mt-1 text-xs text-(--ink-secondary)">
						Best {winStreakBest}
					</div>
				</div>
			</div>

			<div className="flex items-center justify-between px-5 py-4">
				<div className="flex items-center gap-3">
					<span className="flex size-12 items-center justify-center rounded-lg bg-(--hint-pill-bg) text-(--hint-pill-ink)">
						<Flame className="size-6" />
					</span>
					<div>
						<div className="text-sm font-medium text-(--ink-primary)">
							Daily Streak
						</div>
						<div className="text-xs text-(--ink-secondary)">
							Daily Challenges
						</div>
					</div>
				</div>
				<div className="text-right">
					<div className="tabular-nums text-[22px] font-bold leading-none text-(--ink-primary)">
						{dailyStreakCurrent}
					</div>
					<div className="tabular-nums mt-1 text-xs text-(--ink-secondary)">
						Best {dailyStreakBest}
					</div>
				</div>
			</div>
		</div>
	);
}
