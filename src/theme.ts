/**
 * FitCore design tokens: one light palette (Daylight) and one dark palette
 * (Graphite), picked by the phone's own setting. Rules behind them are in
 * fitcore/tmp/ui-revamp/research.md: one typeface, one accent used sparingly,
 * status colours that always travel with a text label, at most three text sizes
 * per screen plus one display size for the hero number.
 */

import { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

export type Palette = {
  bg: string;
  surface: string;
  surface2: string;
  ink: string;
  ink2: string;
  muted: string;
  rule: string;
  accent: string;
  accentInk: string;
  accentWash: string;
  heroNum: string;
  red: string;
  redWash: string;
  amber: string;
  amberWash: string;
  blue: string;
  blueWash: string;
  green: string;
  greenWash: string;
  avatarBg: string;
  avatarInk: string;
  btn2Bg: string;
  btn2Ink: string;
  tabBar: string;
  dim: string;
  whatsapp: string;
  whatsappInk: string;
  bubble: string;
  bubbleInk: string;
};

/** Daylight: Apple-style grouped light. Contrast pass 2026-11-30: darker page and secondary text so cards and labels separate. */
export const light: Palette = {
  bg: '#E9E9EE',
  surface: '#FFFFFF',
  surface2: '#EFEFF3',
  ink: '#0B0B0D',
  ink2: '#2E2E34',
  muted: '#55555C',
  rule: 'rgba(60,60,67,0.18)',
  accent: '#08704A',
  accentInk: '#FFFFFF',
  accentWash: '#E3F2EA',
  heroNum: '#08704A',
  red: '#B8261B',
  redWash: '#FDECEA',
  amber: '#8A5600',
  amberWash: '#FDF1DC',
  blue: '#1D5BB8',
  blueWash: '#E7EFFC',
  green: '#0A7A50',
  greenWash: '#E3F2EA',
  avatarBg: '#E3F2EA',
  avatarInk: '#0A6244',
  btn2Bg: '#E6E6EB',
  btn2Ink: '#111113',
  tabBar: '#F9F9FB',
  dim: 'rgba(0,0,0,0.32)',
  whatsapp: '#11733A',
  whatsappInk: '#FFFFFF',
  bubble: '#DCF8C6',
  bubbleInk: '#111113',
};

/** Graphite: black canvas, dark grouped surfaces, one volt accent. */
export const dark: Palette = {
  bg: '#000000',
  surface: '#1C1C1E',
  surface2: '#2C2C2E',
  ink: '#F5F5F7',
  ink2: '#D1D1D6',
  muted: '#9D9DA4',
  rule: 'rgba(255,255,255,0.12)',
  accent: '#D4FF3A',
  accentInk: '#0B0B0C',
  accentWash: 'rgba(212,255,58,0.14)',
  heroNum: '#D4FF3A',
  red: '#FF6B61',
  redWash: 'rgba(255,107,97,0.16)',
  amber: '#FFC14D',
  amberWash: 'rgba(255,193,77,0.16)',
  blue: '#7DB4FF',
  blueWash: 'rgba(125,180,255,0.16)',
  green: '#4ADE80',
  greenWash: 'rgba(74,222,128,0.14)',
  avatarBg: '#2C2C2E',
  avatarInk: '#D4FF3A',
  btn2Bg: '#2C2C2E',
  btn2Ink: '#F5F5F7',
  tabBar: '#161618',
  dim: 'rgba(0,0,0,0.6)',
  whatsapp: '#25D366',
  whatsappInk: '#0B0B0C',
  bubble: '#005C4B',
  bubbleInk: '#E9EDEF',
};

/** Inter, one family per weight: Android ignores fontWeight on custom fonts. */
export const inter = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
};

export const type = {
  display: { fontFamily: inter.bold, fontSize: 44, lineHeight: 50, letterSpacing: -1.6 },
  amount: { fontFamily: inter.bold, fontSize: 56, lineHeight: 64, letterSpacing: -2.2 },
  largeTitle: { fontFamily: inter.bold, fontSize: 34, lineHeight: 41, letterSpacing: -1.1 },
  title: { fontFamily: inter.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.5 },
  section: { fontFamily: inter.bold, fontSize: 20, lineHeight: 25, letterSpacing: -0.4 },
  headline: { fontFamily: inter.semibold, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  body: { fontFamily: inter.regular, fontSize: 17, lineHeight: 22, letterSpacing: -0.2 },
  callout: { fontFamily: inter.medium, fontSize: 15, lineHeight: 20, letterSpacing: -0.1 },
  footnote: { fontFamily: inter.semibold, fontSize: 13, lineHeight: 18, letterSpacing: 0 },
  caption: { fontFamily: inter.semibold, fontSize: 12, lineHeight: 16, letterSpacing: 0 },
  tab: { fontFamily: inter.semibold, fontSize: 11, lineHeight: 13, letterSpacing: 0 },
};

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28 };

export const radii = { sm: 10, md: 14, lg: 18, xl: 22, sheet: 28, pill: 999 };

/** Numbers should not shift width as digits change. */
export const tabular = { fontVariant: ['tabular-nums' as const] };

export type Appearance = 'dark' | 'light' | 'system';

/** Decision 21: FitCore opens dark unless the gym switches it in Settings. */
export const DEFAULT_APPEARANCE: Appearance = 'dark';

export const AppearanceContext = createContext<Appearance>(DEFAULT_APPEARANCE);

export function useTheme(): { c: Palette; dark: boolean } {
  const choice = useContext(AppearanceContext);
  const scheme = useColorScheme();
  const isDark = choice === 'dark' || (choice === 'system' && scheme === 'dark');
  return { c: isDark ? dark : light, dark: isDark };
}
