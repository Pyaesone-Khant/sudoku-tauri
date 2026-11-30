import { Calendar, FileInput } from "lucide-react";
import { DIFFICULTIES, formatIsoDate, type Difficulty } from "../../api/types";
import { useGame } from "../../context/GameProvider";
import { CTA_PRIMARY, CTA_SECONDARY } from "../ui/cta";

/**
 * Empty-state landing screen allowing the player to start a Standard Game,
 * launch today's Daily Challenge, or import an 81-character Puzzle.
 */
export function WelcomeScreen() {
	const { state, actions, meta } = useGame();
	const todayIso = state.appState
		? formatIsoDate(state.appState.today)
		: null;

	return (
		<section className="mx-auto flex w-full max-w-115 flex-1 flex-col items-center justify-center px-4 py-6 text-center sm:px-6 sm:py-8">
			<h1 className="text-[24px] font-semibold tracking-tight text-(--ink-primary)">
				Start a Puzzle
			</h1>
			<p className="mt-1.5 text-[13px] text-(--ink-secondary)">
				Every Puzzle has a unique solution graded by human solving
				technique.
			</p>

			<div className="mt-6 grid w-full grid-cols-2 gap-2.5">
				{DIFFICULTIES.map((difficulty: Difficulty) => (
					<button
						key={difficulty}
						type="button"
						disabled={meta.isBusy}
						onClick={() =>
							void actions.startStandardGame(difficulty)
						}
						className="rounded-xl border border-(--border-hairline) bg-(--surface-elevated) px-4 py-3 text-left transition-colors hover:border-(--accent) hover:bg-(--accent-soft)/40 disabled:opacity-50"
					>
						<div className="text-[14px] font-semibold text-(--ink-primary)">
							{difficulty}
						</div>
						<div className="mt-0.5 text-[11px] text-(--ink-secondary)">
							Standard Game
						</div>
					</button>
				))}
			</div>

			<div className="mt-4 flex w-full flex-col gap-2">
				{todayIso ? (
					<button
						type="button"
						disabled={meta.isBusy}
						onClick={() =>
							void actions.openDailyChallenge(todayIso)
						}
						className={`w-full ${CTA_PRIMARY}`}
					>
						<Calendar className="size-4" />
						Play Today&apos;s Daily Challenge
					</button>
				) : null}

				<button
					type="button"
					disabled={meta.isBusy}
					onClick={() => actions.openModal("import")}
					className={`w-full ${CTA_SECONDARY}`}
				>
					<FileInput className="size-4" />
					Import 81-Char Puzzle
				</button>
			</div>
		</section>
	);
}
