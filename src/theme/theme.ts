/**
 * Centralized semantic color tokens and celebration palettes for Light and Dark themes.
 * Applied to `document.documentElement` so CSS custom properties stay strictly in sync.
 */

export type ResolvedTheme = 'light' | 'dark';

export interface ThemeTokens {
  '--surface-canvas': string;
  '--surface-elevated': string;
  '--surface-subtle': string;
  '--surface-control': string;
  '--border-hairline': string;
  '--border-strong': string;
  '--ink-primary': string;
  '--ink-secondary': string;
  '--ink-muted': string;
  '--accent': string;
  '--accent-hover': string;
  '--accent-soft': string;
  '--cta-primary-bg': string;
  '--cta-primary-hover': string;
  '--cta-primary-ink': string;
  '--cta-tonal-bg': string;
  '--cta-tonal-hover': string;
  '--cta-tonal-ink': string;
  '--hint-pill-bg': string;
  '--hint-pill-hover': string;
  '--hint-pill-ink': string;
  '--cell-selected': string;
  '--cell-peer': string;
  '--cell-same-digit': string;
  '--cell-hint': string;
  '--cell-mistake-bg': string;
  '--hint-focus-bg': string;
  '--hint-focus-ink': string;
  '--hint-elim-bg': string;
  '--hint-elim-ink': string;
  '--ink-mistake': string;
  '--ink-success': string;
  '--ink-gold': string;
}

/** Light appearance semantic palette (Archival Paper & Fountain Ink). */
export const LIGHT_THEME: ThemeTokens = {
  '--surface-canvas': '#f3f4f6',
  '--surface-elevated': '#ffffff',
  '--surface-subtle': '#e8eaef',
  '--surface-control': '#dde1e8',
  '--border-hairline': '#d4d8e0',
  '--border-strong': '#383d47',
  '--ink-primary': '#16181d',
  '--ink-secondary': '#5f6572',
  '--ink-muted': '#8f96a3',
  '--accent': '#1d4ed8',
  '--accent-hover': '#1e40af',
  '--accent-soft': '#e8effe',
  '--cta-primary-bg': '#1d4ed8',
  '--cta-primary-hover': '#1e40af',
  '--cta-primary-ink': '#ffffff',
  '--cta-tonal-bg': '#e8effe',
  '--cta-tonal-hover': '#d6e3fd',
  '--cta-tonal-ink': '#1e40af',
  '--hint-pill-bg': '#fef3dc',
  '--hint-pill-hover': '#fae7c0',
  '--hint-pill-ink': '#925400',
  '--cell-selected': '#d4e4fe',
  '--cell-peer': '#eff4fc',
  '--cell-same-digit': '#dfeafe',
  '--cell-hint': '#e7f6ec',
  '--cell-mistake-bg': '#fdecec',
  '--hint-focus-bg': '#c7ecd4',
  '--hint-focus-ink': '#166534',
  '--hint-elim-bg': '#fad4d4',
  '--hint-elim-ink': '#b91c1c',
  '--ink-mistake': '#b91c1c',
  '--ink-success': '#166534',
  '--ink-gold': '#a86400',
} as const;

/** Dark appearance semantic palette (Slate Desk & Luminous Ink). */
export const DARK_THEME: ThemeTokens = {
  '--surface-canvas': '#14161a',
  '--surface-elevated': '#1d2026',
  '--surface-subtle': '#262a33',
  '--surface-control': '#303642',
  '--border-hairline': '#323743',
  '--border-strong': '#8b93a4',
  '--ink-primary': '#f1f3f5',
  '--ink-secondary': '#9aa2b1',
  '--ink-muted': '#677082',
  '--accent': '#4c8dff',
  '--accent-hover': '#6ea4ff',
  '--accent-soft': '#1b2c47',
  '--cta-primary-bg': '#2563eb',
  '--cta-primary-hover': '#3b82f6',
  '--cta-primary-ink': '#ffffff',
  '--cta-tonal-bg': '#1b2c47',
  '--cta-tonal-hover': '#243a5e',
  '--cta-tonal-ink': '#7eb2ff',
  '--hint-pill-bg': '#2d2618',
  '--hint-pill-hover': '#3b321f',
  '--hint-pill-ink': '#f5b942',
  '--cell-selected': '#243c63',
  '--cell-peer': '#222731',
  '--cell-same-digit': '#1e3352',
  '--cell-hint': '#163024',
  '--cell-mistake-bg': '#3b1d20',
  '--hint-focus-bg': '#1c4a32',
  '--hint-focus-ink': '#4ade80',
  '--hint-elim-bg': '#572228',
  '--hint-elim-ink': '#f87171',
  '--ink-mistake': '#f87171',
  '--ink-success': '#4ade80',
  '--ink-gold': '#f5b942',
} as const;

/** Theme registry keyed by resolved light/dark mode. */
export const THEMES: Record<ResolvedTheme, ThemeTokens> = {
  light: LIGHT_THEME,
  dark: DARK_THEME,
};

/** Shared celebratory particle palette for Victory confetti and 9-of-9 micro-sparks. */
export const CELEBRATION_PALETTE = [
  '#0a84ff',
  '#5e9eff',
  '#34c759',
  '#f5b942',
  '#ff6961',
  '#af52de',
] as const;

/** Applies all semantic color tokens for `mode` onto `:root`. */
export function applyThemeToDocument(mode: ResolvedTheme): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  root.dataset.theme = mode;
  root.style.colorScheme = mode;
  const tokens = THEMES[mode];
  for (const [token, value] of Object.entries(tokens)) {
    root.style.setProperty(token, value);
  }
}
