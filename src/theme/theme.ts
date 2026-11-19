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

/** Light appearance semantic palette (macOS Cobalt + crisp paper contrast). */
export const LIGHT_THEME: ThemeTokens = {
  '--surface-canvas': '#f5f5f7',
  '--surface-elevated': '#ffffff',
  '--surface-subtle': '#eceef2',
  '--surface-control': '#e3e5ec',
  '--border-hairline': '#d2d2d7',
  '--border-strong': '#424247',
  '--ink-primary': '#1d1d1f',
  '--ink-secondary': '#6e6e73',
  '--ink-muted': '#98989d',
  '--accent': '#0066cc',
  '--accent-hover': '#0055b3',
  '--accent-soft': '#e6f0fc',
  '--cta-primary-bg': '#0066cc',
  '--cta-primary-hover': '#0055b3',
  '--cta-primary-ink': '#ffffff',
  '--cta-tonal-bg': '#e6f0fc',
  '--cta-tonal-hover': '#d5e6fa',
  '--cta-tonal-ink': '#0055b3',
  '--hint-pill-bg': '#fdf4dc',
  '--hint-pill-hover': '#f9ebc6',
  '--hint-pill-ink': '#9a6000',
  '--cell-selected': '#cfe3fc',
  '--cell-peer': '#eef4fc',
  '--cell-same-digit': '#dceafb',
  '--cell-hint': '#e5f5ec',
  '--cell-mistake-bg': '#fdeceb',
  '--hint-focus-bg': '#c6edd6',
  '--hint-focus-ink': '#126138',
  '--hint-elim-bg': '#fad6d3',
  '--hint-elim-ink': '#b91c1c',
  '--ink-mistake': '#d93025',
  '--ink-success': '#1b7f4b',
  '--ink-gold': '#b57300',
} as const;

/** Dark appearance semantic palette (Apple Dark elevated neutrals + accessible Cobalt). */
export const DARK_THEME: ThemeTokens = {
  '--surface-canvas': '#1c1c1e',
  '--surface-elevated': '#262629',
  '--surface-subtle': '#2f2f34',
  '--surface-control': '#38383f',
  '--border-hairline': '#3a3a3e',
  '--border-strong': '#8e8e93',
  '--ink-primary': '#f5f5f7',
  '--ink-secondary': '#a1a1a6',
  '--ink-muted': '#6e6e73',
  '--accent': '#5e9eff',
  '--accent-hover': '#7cb0ff',
  '--accent-soft': '#1e3148',
  '--cta-primary-bg': '#0a84ff',
  '--cta-primary-hover': '#2994ff',
  '--cta-primary-ink': '#ffffff',
  '--cta-tonal-bg': '#1e3148',
  '--cta-tonal-hover': '#27405e',
  '--cta-tonal-ink': '#7bb3ff',
  '--hint-pill-bg': '#2f291a',
  '--hint-pill-hover': '#3c3420',
  '--hint-pill-ink': '#f5b942',
  '--cell-selected': '#2b456b',
  '--cell-peer': '#272c36',
  '--cell-same-digit': '#243957',
  '--cell-hint': '#1e372a',
  '--cell-mistake-bg': '#3f2224',
  '--hint-focus-bg': '#225238',
  '--hint-focus-ink': '#6ee7a8',
  '--hint-elim-bg': '#572429',
  '--hint-elim-ink': '#ff8a80',
  '--ink-mistake': '#ff6961',
  '--ink-success': '#4cd987',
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
