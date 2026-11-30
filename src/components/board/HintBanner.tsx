import { Lightbulb, X } from "lucide-react";
import { formatTechniqueName } from "../../api/types";
import { useGame } from "../../context/GameProvider";

/**
 * Displays the active Smart Hint explanation with Apply and Dismiss actions.
 */
export function HintBanner() {
	const { state, actions, meta } = useGame();
	const hint = state.game?.active_hint;

	if (!hint || state.game?.status !== "Active") {
		return null;
	}

	const title =
		hint.kind === "FixMistake"
			? "Fix Mistake first"
			: formatTechniqueName(hint.technique);
	const ctaLabel =
		hint.kind === "FixMistake" ? "Clear Mistake" : `Apply ${hint.digit}`;

	return (
		<div
			role="status"
			aria-live="polite"
			className="flex items-start justify-between gap-3 rounded-xl border border-(--border-hairline) bg-(--surface-elevated) px-3.5 py-2.5 shadow-xs"
		>
			<div className="flex items-start gap-2.5">
				<span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-md bg-(--cell-hint) text-(--ink-success)">
					<Lightbulb className="size-3.5" />
				</span>
				<div>
					<p className="text-[12px] font-semibold text-(--ink-primary)">
						{title}
					</p>
					<p className="mt-0.5 text-[12px] leading-snug text-(--ink-secondary)">
						{hint.explanation}
					</p>
				</div>
			</div>

			<div className="flex shrink-0 items-center gap-1.5">
				<button
					type="button"
					disabled={meta.isBusy}
					onClick={() => void actions.applyHint()}
					className="rounded-md bg-(--cta-primary-bg) px-2.5 py-1 text-[12px] font-medium text-(--cta-primary-ink) transition-colors hover:bg-(--cta-primary-hover) disabled:opacity-50"
				>
					{ctaLabel}
				</button>
				<button
					type="button"
					onClick={() => void actions.dismissHint()}
					aria-label="Dismiss Hint"
					className="flex size-6 items-center justify-center rounded-md text-(--ink-secondary) hover:bg-(--surface-subtle) hover:text-(--ink-primary)"
				>
					<X className="size-3.5" />
				</button>
			</div>
		</div>
	);
}
