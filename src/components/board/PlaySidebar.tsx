import {
	Check,
	Copy,
	FileInput,
	Pause,
	Play,
	Plus,
	RotateCcw,
	RotateCw,
} from "lucide-react";
import { useState } from "react";
import { formatDisplayDate, formatSolveTime } from "../../api/types";
import { useGame } from "../../context/GameProvider";
import { CTA_GHOST, CTA_TONAL } from "../ui/cta";
import { ControlBar } from "./ControlBar";
import { NumberPad } from "./NumberPad";

/**
 * 4-zone solving sidebar pairing active game status, metric strip, solving tools,
 * tactile NumberPad, and session footer actions.
 */
export function PlaySidebar() {
	const { state, actions, meta } = useGame();
	const { appState, game, displaySolveTimeSecs } = state;
	const [copiedPuzzle, setCopiedPuzzle] = useState(false);

	if (!game) {
		return null;
	}

	const hasBothSlots = Boolean(
		appState?.has_in_progress_standard && appState?.in_progress_daily_date,
	);
	const modeLabel =
		game.kind.type === "Daily"
			? `Daily ${formatDisplayDate(game.kind.date)}`
			: game.kind.type === "Imported"
				? "Imported Puzzle"
				: "Standard Game";

	const isPaused = game.status === "Paused";

	const handleCopyPuzzle = async () => {
		try {
			await navigator.clipboard.writeText(game.puzzle_string);
			setCopiedPuzzle(true);
			window.setTimeout(() => setCopiedPuzzle(false), 1800);
		} catch {
			// Clipboard unavailable in restricted contexts.
		}
	};

	return (
		<aside className="flex w-full shrink-0 flex-col gap-6 aspect-square justify-center">
			{/* Zone 1: Header + Quiet Utility Icons */}
			<div className="flex min-h-10 items-center justify-between gap-2">
				<div className="min-w-0">
					<div className="text-[17px] font-semibold leading-tight tracking-tight text-(--ink-primary)">
						{game.difficulty}
					</div>
					<div className="truncate text-[12px] text-(--ink-secondary)">
						{modeLabel}
					</div>
				</div>

				<div className="flex shrink-0 items-center gap-0.5">
					<button
						type="button"
						onClick={() => void handleCopyPuzzle()}
						title="Copy 81-character Puzzle string"
						aria-label="Copy Puzzle string"
						className="flex size-7 items-center justify-center rounded-md text-(--ink-secondary) transition-colors hover:bg-(--surface-subtle) hover:text-(--ink-primary)"
					>
						{copiedPuzzle ? (
							<Check className="size-3.5 text-(--ink-success)" />
						) : (
							<Copy className="size-3.5" />
						)}
					</button>

					<button
						type="button"
						disabled={meta.isBusy || game.status === "Completed"}
						onClick={() => actions.requestRestart()}
						title="Restart Puzzle"
						aria-label="Restart"
						className="flex size-7 items-center justify-center rounded-md text-(--ink-secondary) transition-colors hover:bg-(--surface-subtle) hover:text-(--ink-primary) disabled:opacity-35"
					>
						<RotateCcw className="size-3.5" />
					</button>

					<button
						type="button"
						disabled={game.status === "Completed" || meta.isBusy}
						onClick={() =>
							void (isPaused
								? actions.resumeGame()
								: actions.pauseGame())
						}
						title="Pause / Resume (P)"
						aria-label={isPaused ? "Resume" : "Pause"}
						className="flex size-7 items-center justify-center rounded-md text-(--ink-secondary) transition-colors hover:bg-(--surface-subtle) hover:text-(--ink-primary) disabled:opacity-35"
					>
						{isPaused ? (
							<Play className="size-3.5" />
						) : (
							<Pause className="size-3.5" />
						)}
					</button>
				</div>
			</div>

			{hasBothSlots ? (
				<button
					type="button"
					onClick={() =>
						void actions.switchActiveSlot(
							appState?.active_slot === "Standard"
								? "Daily"
								: "Standard",
						)
					}
					className={CTA_GHOST}
				>
					<RotateCw className="size-3.5" />
					{appState?.active_slot === "Standard"
						? "Switch to in-progress Daily"
						: "Switch to in-progress Standard"}
				</button>
			) : null}

			{/* Borderless typographic metric strip */}
			<div className="grid grid-cols-3 border-b border-(--border-hairline) pb-3 text-center">
				<div>
					<div className="tabular-nums text-[16px] font-semibold leading-tight text-(--ink-primary)">
						{formatSolveTime(displaySolveTimeSecs)}
					</div>
					<div className="mt-0.5 text-[10px] font-medium text-(--ink-secondary)">
						Solve Time
					</div>
				</div>
				<div>
					<div
						className={`tabular-nums text-[16px] font-semibold leading-tight ${
							game.mistakes > 0
								? "text-(--ink-mistake)"
								: "text-(--ink-primary)"
						}`}
					>
						{game.mistakes}
					</div>
					<div className="mt-0.5 text-[10px] font-medium text-(--ink-secondary)">
						Mistakes
					</div>
				</div>
				<div>
					<div className="tabular-nums text-[16px] font-semibold leading-tight text-(--ink-primary)">
						{game.score.final_score.toLocaleString()}
					</div>
					<div className="mt-0.5 text-[10px] font-medium text-(--ink-secondary)">
						Score
					</div>
				</div>
			</div>

			{/* Zone 2: Two-tier solving tools */}
			<ControlBar />

			{/* Zone 3: Hero tactile keycap Number Pad */}
			<NumberPad />

			{/* Zone 4: Calm session footer (uniform h-10 CTA height) */}
			<div className="flex items-center gap-2 pt-0.5">
				<button
					type="button"
					onClick={() => actions.openModal("newGame")}
					className={`flex-1 ${CTA_TONAL}`}
				>
					<Plus className="size-3.5" />
					New Game
				</button>

				<button
					type="button"
					disabled={meta.isBusy}
					onClick={() => actions.openModal("import")}
					className={CTA_GHOST}
				>
					<FileInput className="size-3.5" />
					Import
				</button>
			</div>
		</aside>
	);
}
