import { colors, semanticColors } from '@/design/tokens';

/** WCAG 2.x relative luminance and contrast ratio for #RRGGBB colours. */
function luminance(hex: string): number {
  const channel = (start: number): number => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

function contrast(a: string, b: string): number {
  const light = Math.max(luminance(a), luminance(b));
  const dark = Math.min(luminance(a), luminance(b));
  return (light + 0.05) / (dark + 0.05);
}

const { ivory, plum, mutedSage, terracotta } = colors;
const { textMuted, borderStrong } = semanticColors;

// [name, foreground, background, ratio quoted in docs/DESIGN_SYSTEM.md]
const TEXT_PAIRS = [
  ['plum on ivory', plum, ivory, 12.69],
  ['plum on muted sage', plum, mutedSage, 8.4],
  ['ivory on plum', ivory, plum, 12.69],
  ['textMuted on ivory', textMuted, ivory, 5.02],
] as const;

const EDGE_AND_ICON_PAIRS = [
  ['borderStrong on ivory', borderStrong, ivory, 3.78],
  ['terracotta on ivory', terracotta, ivory, 3.05],
  ['plum on ivory', plum, ivory, 12.69],
  ['plum on muted sage', plum, mutedSage, 8.4],
  ['ivory tick on plum', ivory, plum, 12.69],
] as const;

describe('colour contrast (WCAG AA)', () => {
  it('computes the reference ratios', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#767676', '#FFFFFF')).toBeCloseTo(4.54, 2);
  });

  it.each(TEXT_PAIRS)('text: %s reaches 4.5', (_name, fg, bg, documented) => {
    expect(contrast(fg, bg)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(fg, bg)).toBeCloseTo(documented, 2);
  });

  it.each(EDGE_AND_ICON_PAIRS)(
    'edges and icons: %s reaches 3',
    (_name, fg, bg, documented) => {
      expect(contrast(fg, bg)).toBeGreaterThanOrEqual(3);
      expect(contrast(fg, bg)).toBeCloseTo(documented, 2);
    },
  );

  it('uses approved pairs for the semantic roles', () => {
    const { background, surface, textPrimary, primary, onPrimary } =
      semanticColors;
    expect(contrast(textPrimary, background)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(textPrimary, surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(onPrimary, primary)).toBeGreaterThanOrEqual(4.5);
  });

  // Why accents are never text. If a palette change makes one pass, revisit
  // the rule here, in DESIGN_SYSTEM.md, and in the accent-text toolchain test.
  it.each(['terracotta', 'sage', 'gold', 'amber', 'blush'] as const)(
    '%s is not readable as text on either surface',
    (accent) => {
      expect(contrast(colors[accent], ivory)).toBeLessThan(4.5);
      expect(contrast(colors[accent], mutedSage)).toBeLessThan(4.5);
    },
  );
});
