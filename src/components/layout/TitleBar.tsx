import { HelpCircle, Volume2, VolumeX } from 'lucide-react';
import { useGame, type AppTab } from '../../context/GameProvider';
import { usePreferences } from '../../context/PreferencesProvider';
import { SettingsPopover } from './SettingsPopover';

const TABS: readonly { id: AppTab; label: string }[] = [
  { id: 'play', label: 'Play' },
  { id: 'daily', label: 'Daily' },
  { id: 'stats', label: 'Stats' },
];

/**
 * macOS-native overlay titlebar with drag region, segmented navigation, and quick utility actions.
 */
export function TitleBar() {
  const { state, actions } = useGame();
  const { muted, toggleMuted } = usePreferences();

  return (
    <header
      data-tauri-drag-region
      style={{ viewTransitionName: 'titlebar' }}
      className="relative z-30 grid h-12 shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-[var(--border-hairline)] bg-[var(--surface-elevated)]/85 px-4 backdrop-blur-md"
    >
      <div data-tauri-drag-region className="flex items-center pl-16">
        <span className="hidden text-[13px] font-semibold tracking-tight text-[var(--ink-primary)] sm:inline">
          Sudoku
        </span>
      </div>

      <nav
        aria-label="Primary navigation"
        className="flex items-center justify-self-center rounded-lg bg-[var(--surface-subtle)] p-0.5"
      >
        {TABS.map((tab) => {
          const active = state.activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => actions.setActiveTab(tab.id)}
              aria-current={active ? 'page' : undefined}
              className={`rounded-md px-3.5 py-1 text-[12px] font-medium transition-colors ${
                active
                  ? 'bg-[var(--surface-elevated)] text-[var(--ink-primary)]'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      <div className="flex items-center justify-self-end gap-1.5">
        <button
          type="button"
          onClick={() => actions.openModal('shortcuts')}
          aria-label="Keyboard Shortcuts"
          title="Keyboard Shortcuts (⌘/)"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
        >
          <HelpCircle className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={toggleMuted}
          aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
          title={muted ? 'Sound muted' : 'Sound on'}
          className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        </button>

        <SettingsPopover />
      </div>
    </header>
  );
}
