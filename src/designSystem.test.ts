/// <reference types="vite/client" />

import { describe, expect, it } from 'vitest';
import { DARK_THEME, LIGHT_THEME } from './theme/theme';

const componentSources = import.meta.glob('./components/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('Design system invariants', () => {
  it('keeps LIGHT_THEME and DARK_THEME keys symmetric with valid hex colors', () => {
    const lightKeys = Object.keys(LIGHT_THEME).sort();
    const darkKeys = Object.keys(DARK_THEME).sort();
    expect(lightKeys).toEqual(darkKeys);

    for (const [key, value] of [...Object.entries(LIGHT_THEME), ...Object.entries(DARK_THEME)]) {
      expect(value, `${key} should be a hex color`).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it('forbids raw hex colors and default Tailwind palette classes inside src/components', () => {
    const entries = Object.entries(componentSources);
    expect(entries.length).toBeGreaterThan(0);

    const forbiddenPattern =
      /#[0-9a-fA-F]{3,8}\b|\b(?:bg|text|border|ring)-(?:blue|red|green|amber|yellow|gray|slate|zinc|neutral|emerald|rose)-\d+/g;

    for (const [file, source] of entries) {
      expect(typeof source).toBe('string');
      const matches = String(source).match(forbiddenPattern);
      expect(matches, `Found hardcoded color tokens in ${file}`).toBeNull();
    }
  });
});
