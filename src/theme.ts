/**
 * Fitcore counter-sheet tokens.
 *
 * One palette, one radius, one type scale. The direction this follows is the
 * saved "Counter Sheet" design: warm off-white paper, dark green ink, a single
 * green accent, and numbers that line up in a column.
 *
 * Contrast was measured against the paper background (#F6F7F4):
 *   ink #101C16 ~16:1, ink2 #3A4A42 ~8.9:1, muted #5A6A62 ~5.3:1,
 *   accent #0E7C55 ~4.9:1. All above 4.5:1 for body text.
 */

export const color = {
  paper: '#F6F7F4',
  card: '#FFFFFF',
  ink: '#101C16',
  ink2: '#3A4A42',
  muted: '#5A6A62',
  rule: '#DFE3DB',
  ruleStrong: '#C7CEC4',
  accent: '#0E7C55',
  accentInk: '#0A6244',
  accentWash: '#E4F1EA',
  warn: '#8A5A00',
  warnWash: '#FBF0DC',
  alert: '#9E2B25',
  alertWash: '#FBE7E5',
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

export const radius = 8;

export const font = {
  /** Section eyebrows: HEARTBEAT / BRANCH 3 / 29 NOV */
  eyebrow: { fontSize: 11, fontWeight: '700' as const, letterSpacing: 1.2 },
  headline: { fontSize: 28, fontWeight: '700' as const, letterSpacing: -0.4, lineHeight: 33 },
  title: { fontSize: 20, fontWeight: '700' as const, letterSpacing: -0.2, lineHeight: 26 },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 21 },
  bodyStrong: { fontSize: 15, fontWeight: '600' as const, lineHeight: 21 },
  small: { fontSize: 13, fontWeight: '400' as const, lineHeight: 18 },
  smallStrong: { fontSize: 13, fontWeight: '600' as const, lineHeight: 18 },
  micro: { fontSize: 12, fontWeight: '500' as const, lineHeight: 16 },
};

/** Numbers should not shift width as digits change. */
export const tabular = { fontVariant: ['tabular-nums' as const] };

