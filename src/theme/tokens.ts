/**
 * TempWage design tokens — single source of truth.
 *
 * Replaces the 62 hardcoded hex values that were previously scattered across
 * the screen files (including 4 near-identical oranges and a dozen navies).
 * Values are the dominant ones from the Figma file; outliers were collapsed.
 */

export const color = {
  // Brand
  navy: '#07172B',
  navyDeep: '#06172B',
  orange: '#FF7900',

  // Surfaces
  bg: '#F4F6F9',
  surface: '#FFFFFF',
  surfaceSunken: '#F4F5F8',
  accentSoft: '#FFF0DF',

  // Text
  textPrimary: '#0B192B',
  textSecondary: '#858B95',
  textTertiary: '#737B86',
  textOnNavy: '#FFFFFF',
  textOnNavyMuted: '#D5DCE6',
  textOnOrange: '#07172B',
  placeholder: '#707783',

  // Lines
  border: '#E7E9ED',

  // Status
  success: '#236B57',
  warning: '#B4690E',
  danger: '#B3261E',
  info: '#2B5F9E',
} as const;

/** 4pt spacing scale. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 32,
  '4xl': 40,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  pill: 999,
} as const;

/**
 * Type scale. `weight` values are React Native fontWeight strings.
 * Headings use negative tracking, matching the Figma frames.
 */
export const type = {
  display: { fontSize: 48, lineHeight: 56, fontWeight: '800', letterSpacing: -1 },
  h1: { fontSize: 32, lineHeight: 39, fontWeight: '800', letterSpacing: -0.7 },
  h2: { fontSize: 27, lineHeight: 34, fontWeight: '800', letterSpacing: -0.5 },
  h3: { fontSize: 22, lineHeight: 28, fontWeight: '800', letterSpacing: -0.4 },
  title: { fontSize: 18, lineHeight: 24, fontWeight: '700', letterSpacing: 0 },
  body: { fontSize: 15, lineHeight: 21, fontWeight: '400', letterSpacing: 0 },
  bodyStrong: { fontSize: 15, lineHeight: 21, fontWeight: '600', letterSpacing: 0 },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '600', letterSpacing: 0 },
  caption: { fontSize: 12, lineHeight: 17, fontWeight: '400', letterSpacing: 0 },
  overline: { fontSize: 10, lineHeight: 14, fontWeight: '800', letterSpacing: 0.4 },
} as const;

/** Minimum touch target per platform accessibility guidance. */
export const HIT_SLOP = { top: 8, bottom: 8, left: 8, right: 8 } as const;
export const MIN_TAP = 44;

export type ColorToken = keyof typeof color;
