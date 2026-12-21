import { describe, expect, it } from 'vitest';
import { THEME_NAMES, contrastRatio, palette, themes } from './index';

const AA_TEXT = 4.5;
const AA_LARGE = 3;

describe('contrast', () => {
  it('computes known ratios', () => {
    expect(contrastRatio('#000000', '#FFFFFF')).toBeCloseTo(21, 1);
    expect(contrastRatio('#FFFFFF', '#FFFFFF')).toBeCloseTo(1, 5);
  });

  for (const name of THEME_NAMES) for (const scheme of ['light', 'dark'] as const) {
    const c = themes[name][scheme];
    it(`${name} ${scheme}: body text meets AA on background and surface`, () => {
      expect(contrastRatio(c.textPrimary, c.background)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.textPrimary, c.surface)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.textSecondary, c.background)).toBeGreaterThanOrEqual(AA_TEXT);
    });
    it(`${name} ${scheme}: primary button text meets AA`, () => {
      expect(contrastRatio(c.textOnPrimary, c.primary)).toBeGreaterThanOrEqual(AA_TEXT);
    });
    it(`${name} ${scheme}: danger and accent usable for large text / icons`, () => {
      expect(contrastRatio(c.danger, c.background)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.accent, c.background)).toBeGreaterThanOrEqual(AA_LARGE);
    });
    it(`${name} ${scheme}: header band, soft buttons and tinted icon circles are readable`, () => {
      expect(contrastRatio(c.onHeader, c.header)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.onHeaderMuted, c.header)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.primary, c.primarySoft)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.textSecondary, c.surface)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.textSecondary, c.surfaceRaised)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.primary, c.background)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.primary, c.selectedChip)).toBeGreaterThanOrEqual(AA_TEXT);
      for (const tint of c.tints) expect(contrastRatio(tint.fg, tint.bg)).toBeGreaterThanOrEqual(AA_TEXT);
    });
    it(`${name} ${scheme}: header text stays readable along the whole gradient, button text on its lighter top`, () => {
      for (const end of [c.headerFrom, c.headerTo]) {
        expect(contrastRatio(c.onHeader, end)).toBeGreaterThanOrEqual(AA_TEXT);
        expect(contrastRatio(c.onHeaderMuted, end)).toBeGreaterThanOrEqual(AA_TEXT);
      }
      expect(contrastRatio(c.textOnPrimary, c.primaryLight)).toBeGreaterThanOrEqual(AA_TEXT);
    });
    it(`${name} ${scheme}: text on danger / warning / primary fills and on the selected tab meets AA`, () => {
      expect(contrastRatio(c.onDanger, c.danger)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.onWarning, c.warning)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.textOnPrimary, c.primary)).toBeGreaterThanOrEqual(AA_TEXT);
      expect(contrastRatio(c.onHeader, c.tabActive)).toBeGreaterThanOrEqual(AA_TEXT);
    });
  }

  it('documents that sage is not a text color', () => {
    expect(contrastRatio(palette.sage, palette.offWhite)).toBeLessThan(AA_LARGE);
  });
});
