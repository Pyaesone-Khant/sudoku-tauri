import { ModalHeader, ModalShell } from '../ui/ModalShell';

interface ShortcutsDialogProps {
  open: boolean;
  onClose: () => void;
}

const NAVIGATION_SHORTCUTS = [
  { keys: '↑ ↓ ← → / WASD', label: 'Move selected cell' },
  { keys: '⌘/⇧ + Click or Drag', label: 'Select multiple cells for batch Notes' },
  { keys: '1 – 9', label: 'Place digit (or batch Note when multi-selected)' },
  { keys: '⇧ + 1 – 9 / ⇧ + Click', label: 'Quick-toggle a Note' },
  { keys: '⌫ / Delete / 0', label: 'Erase digit or Notes' },
] as const;

const ACTION_SHORTCUTS = [
  { keys: 'N', label: 'Toggle Notes mode' },
  { keys: '⇧N', label: 'Auto-fill legal candidate Notes' },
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
  return (
    <ModalShell open={open} ariaLabel="Keyboard Shortcuts" maxWidthClass="max-w-md">
      <ModalHeader title="Keyboard Shortcuts" onClose={onClose} />

      <div className="mt-4 space-y-4">
        <ShortcutGroup title="Board & Entry" items={NAVIGATION_SHORTCUTS} />
        <ShortcutGroup title="Tools & Navigation" items={ACTION_SHORTCUTS} />
      </div>
    </ModalShell>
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
