import type { ReactNode } from 'react';
import { X } from 'lucide-react';

interface ModalShellProps {
  open: boolean;
  ariaLabel: string;
  maxWidthClass?: 'max-w-sm' | 'max-w-md';
  children: ReactNode;
}

/**
 * Shared macOS-native modal backdrop and elevated dialog container.
 */
export function ModalShell({
  open,
  ariaLabel,
  maxWidthClass = 'max-w-sm',
  children,
}: ModalShellProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4 backdrop-blur-xs"
    >
      <div
        className={`w-full ${maxWidthClass} rounded-2xl border border-[var(--border-hairline)] bg-[var(--surface-elevated)] p-5 shadow-xl`}
      >
        {children}
      </div>
    </div>
  );
}

interface ModalHeaderProps {
  title: string;
  onClose?: () => void;
  trailing?: ReactNode;
}

/**
 * Consistent dialog header with optional close button or status badge.
 */
export function ModalHeader({ title, onClose, trailing }: ModalHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[16px] font-semibold tracking-tight text-[var(--ink-primary)]">
        {title}
      </h2>
      {trailing ??
        (onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--ink-secondary)] transition-colors hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        ) : null)}
    </div>
  );
}
