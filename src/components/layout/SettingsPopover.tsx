import { Monitor, Moon, SlidersHorizontal, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
	usePreferences,
	type ThemePreference,
} from "../../context/PreferencesProvider";

const THEME_OPTIONS: readonly {
	id: ThemePreference;
	label: string;
	icon: typeof Sun;
}[] = [
	{ id: "system", label: "System", icon: Monitor },
	{ id: "light", label: "Light", icon: Sun },
	{ id: "dark", label: "Dark", icon: Moon },
];

/**
 * Titlebar Settings trigger and popover for Appearance, Play rules, and Sound cues.
 */
export function SettingsPopover() {
	const {
		theme,
		muted,
		highlightPeers,
		highlightSameDigit,
		showMistakeAlerts,
		setTheme,
		toggleMuted,
		toggleHighlightPeers,
		toggleHighlightSameDigit,
		toggleShowMistakeAlerts,
	} = usePreferences();
	const [settingsOpen, setSettingsOpen] = useState(false);
	const popoverRef = useRef<HTMLDivElement>(null);

	useEffect(() => {
		if (!settingsOpen) {
			return;
		}
		function handleOutside(event: MouseEvent) {
			if (
				popoverRef.current &&
				!popoverRef.current.contains(event.target as Node)
			) {
				setSettingsOpen(false);
			}
		}
		window.addEventListener("mousedown", handleOutside);
		return () => window.removeEventListener("mousedown", handleOutside);
	}, [settingsOpen]);

	return (
		<div ref={popoverRef} className="relative">
			<button
				type="button"
				onClick={() => setSettingsOpen((open) => !open)}
				aria-label="Appearance settings"
				aria-expanded={settingsOpen}
				className={`flex size-7 items-center justify-center rounded-md transition-colors ${
					settingsOpen
						? "bg-(--surface-subtle) text-(--ink-primary)"
						: "text-(--ink-secondary) hover:bg-(--surface-subtle) hover:text-(--ink-primary)"
				}`}
			>
				<SlidersHorizontal className="size-3.5" />
			</button>

			{settingsOpen ? (
				<div
					role="dialog"
					aria-label="Settings"
					onMouseDown={(event) => event.stopPropagation()}
					className="absolute right-0 top-9 z-40 w-64 rounded-xl border border-(--border-hairline) bg-(--surface-elevated) p-3 shadow-lg"
				>
					<div className="mb-2 text-[12px] font-medium text-(--ink-secondary)">
						Appearance
					</div>
					<div className="grid grid-cols-3 gap-1 rounded-lg bg-(--surface-subtle) p-0.5">
						{THEME_OPTIONS.map((opt) => {
							const Icon = opt.icon;
							const selected = theme === opt.id;
							return (
								<button
									key={opt.id}
									type="button"
									onClick={() => setTheme(opt.id)}
									className={`flex flex-col items-center gap-1 rounded-md py-1.5 text-[11px] font-medium transition-colors ${
										selected
											? "bg-(--surface-elevated) text-(--ink-primary)"
											: "text-(--ink-secondary) hover:text-(--ink-primary)"
									}`}
								>
									<Icon className="size-3.5" />
									{opt.label}
								</button>
							);
						})}
					</div>

					<div className="mt-3 space-y-2 border-t border-(--border-hairline) pt-2.5">
						<div className="text-[12px] font-medium text-(--ink-secondary)">
							Play rules
						</div>
						<PreferenceSwitchRow
							label="Show Mistake alerts"
							checked={showMistakeAlerts}
							onToggle={toggleShowMistakeAlerts}
						/>
						<PreferenceSwitchRow
							label="Highlight matching digits"
							checked={highlightSameDigit}
							onToggle={toggleHighlightSameDigit}
						/>
						<PreferenceSwitchRow
							label="Highlight row, col & box"
							checked={highlightPeers}
							onToggle={toggleHighlightPeers}
						/>
					</div>

					<div className="mt-3 flex items-center justify-between border-t border-(--border-hairline) pt-2.5">
						<span className="text-[12px] text-(--ink-secondary)">
							Sound cues
						</span>
						<button
							type="button"
							onClick={toggleMuted}
							className="rounded-md bg-(--surface-subtle) px-2.5 py-1 text-[11px] font-medium text-(--ink-primary) hover:bg-(--surface-control)"
						>
							{muted ? "Muted" : "On"}
						</button>
					</div>
				</div>
			) : null}
		</div>
	);
}

function PreferenceSwitchRow({
	label,
	checked,
	onToggle,
}: {
	label: string;
	checked: boolean;
	onToggle: () => void;
}) {
	return (
		<div className="flex items-center justify-between gap-2">
			<span className="text-[12px] text-(--ink-primary)">{label}</span>
			<button
				type="button"
				role="switch"
				aria-label={label}
				aria-checked={checked}
				onClick={onToggle}
				className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors ${
					checked ? "bg-(--cta-primary-bg)" : "bg-(--surface-control)"
				}`}
			>
				<span
					className={`size-4 rounded-full bg-(--cta-primary-ink) shadow-xs transition-transform ${
						checked ? "translate-x-4" : "translate-x-0"
					}`}
				/>
			</button>
		</div>
	);
}
