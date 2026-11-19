/**
 * Shared CTA class recipes guaranteeing uniform `40px` (`h-10`) height,
 * `12px` (`rounded-xl`) corners, and consistent token contrast across every screen and dialog.
 */

const CTA_BASE =
  'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-4 text-[13px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45';

/** Primary filled Cobalt CTA (e.g., Resume veil, Play Daily Challenge, Submit/New Game). */
export const CTA_PRIMARY = `${CTA_BASE} bg-[var(--cta-primary-bg)] text-[var(--cta-primary-ink)] hover:bg-[var(--cta-primary-hover)]`;

/** Tonal Cobalt CTA for calm secondary-primary actions (e.g., sidebar New Game). */
export const CTA_TONAL = `${CTA_BASE} bg-[var(--cta-tonal-bg)] text-[var(--cta-tonal-ink)] hover:bg-[var(--cta-tonal-hover)]`;

/** Outlined neutral CTA for secondary actions (e.g., Import, Cancel, Copy Result). */
export const CTA_SECONDARY = `${CTA_BASE} border border-[var(--border-hairline)] bg-[var(--surface-elevated)] text-[var(--ink-primary)] hover:bg-[var(--surface-subtle)]`;

/** Subtle transparent/hairline CTA for muted footer/dialog actions. */
export const CTA_GHOST = `${CTA_BASE} border border-[var(--border-hairline)] bg-transparent text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink-primary)]`;

/** Destructive confirmation CTA (only inside confirmation dialogs). */
export const CTA_DANGER = `${CTA_BASE} bg-[var(--ink-mistake)] text-[var(--cta-primary-ink)] hover:opacity-90`;
