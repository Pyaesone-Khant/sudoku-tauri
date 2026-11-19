import { X } from 'lucide-react';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const NAVIGATION_SHORTCUTS = [
  { keys: '↑ ↓ ← → / WASD', label: 'Move selected cell' },
  { keys: '1 – 9', label: 'Place digit (or Note when Notes mode is on)' },
  { keys: '⇧ + 1 – 9 / ⇧ + Click', label: 'Quick-toggle a Note' },
  { keys: '⌫ / Delete / 0', label: 'Erase digit or Notes' },
] as const;

const ACTION_SHORTCUTS = [
  { keys: 'N', label: 'Toggle Notes mode' },
  { keys: 'H', label: 'Smart Hint' },
  { keys: 'P', label: 'Pause / Resume' },
  { keys: '⌘Z / ⌘⇧Z', label: 'Undo / Redo move' },
  { keys: '⌘N / ⌘I / ⌘D', label: 'New Game / Import / Today’s Daily' },
  { keys: '⌘1 / ⌘2 / ⌘3', label: 'Play / Daily / Stats' },
  { keys: '⌘/', label: 'Keyboard Shortcuts' },
] as const;

/**
 * macOS Keyboard Shortcuts reference sheet (`⌘/`).
 */
export function ShortcutsDialog({ open, onClose }: ShortcutsDialogProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Keyboard Shortcuts"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">
            Keyboard Shortcuts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          <ShortcutGroup title="Board & Entry" items={NAVIGATION_SHORTCUTS} />
          <ShortcutGroup title="Tools & Navigation" items={ACTION_SHORTCUTS} />
        </div>
      </div>
    </div>
  );
}

function ShortcutGroup({
  title,
  items,
}: {
  title: string;
  items: readonly { keys: string; label: string }[];
}) {
  return (
    <div>
      <h3 className="mb-1.5 text-[11px] font-semibold text-[var(--ink-secondary)]">{title}</h3>
      <div className="divide-y divide-[var(--border-hairline)] rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-canvas)]">
        {items.map((item) => (
          <div key={item.keys} className="flex items-center justify-between px-3 py-2 text-[12px]">
            <span className="text-[var(--ink-primary)]">{item.label}</span>
            <kbd className="rounded-md border border-[var(--border-hairline)] bg-[var(--surface-elevated)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink-secondary)]">
              {item.keys}
            </kbd>
          </div>
        ))}
      </div>
    </div>
  );
}
