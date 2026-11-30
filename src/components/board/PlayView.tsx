import { ViewTransition } from "react";
import { useGame } from "../../context/GameProvider";
import { useKeyboardControls } from "../../hooks/useKeyboardControls";
import { HintBanner } from "./HintBanner";
import { PlaySidebar } from "./PlaySidebar";
import { SudokuBoard } from "./SudokuBoard";
import { VictorySummary } from "./VictorySummary";
import { WelcomeScreen } from "./WelcomeScreen";

/**
 * Primary solving workspace composing the 9×9 SudokuBoard, PlaySidebar,
 * floating HintBanner, VictorySummary, and empty-state WelcomeScreen.
 */
export function PlayView() {
	const { state, actions, meta } = useGame();
	const { game } = state;

	useKeyboardControls(
		state.activeTab === "play" && state.activeModal === null,
	);

	if (meta.isLoading) {
		return (
			<div className="flex flex-1 items-center justify-center text-[13px] text-(--ink-secondary)">
				Loading…
			</div>
		);
	}

	if (!game) {
		return <WelcomeScreen />;
	}

	return (
		<section className="relative flex w-full flex-1 items-center justify-center px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-7">
			{game.active_hint ? (
				<ViewTransition
					enter="vt-banner-in"
					exit="vt-banner-out"
					default="none"
				>
					<div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex justify-center px-4 sm:px-6">
						<div className="pointer-events-auto w-full max-w-7xl">
							<HintBanner />
						</div>
					</div>
				</ViewTransition>
			) : null}

			<div className="w-full lg:max-w-5xl grid lg:grid-cols-5 items-center gap-8 max-w-md">
				<div className="lg:col-span-3 w-full">
					<SudokuBoard />
				</div>
				<div className="lg:col-span-2 w-full">
					<PlaySidebar />
				</div>
			</div>

			<VictorySummary
				game={game}
				onNewStandardGame={() => actions.openModal("newGame")}
				onOpenDailyCalendar={() => actions.setActiveTab("daily")}
			/>
		</section>
	);
}
