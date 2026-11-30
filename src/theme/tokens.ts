import type { TextStyle, ViewStyle } from 'react-native';

/** Inter is bundled as static weights; Android needs a family per weight. */
export const FONTS = {
  regular: 'Inter-Regular',
  medium: 'Inter-Medium',
  semibold: 'Inter-SemiBold',
  bold: 'Inter-Bold',
  heavy: 'Inter-ExtraBold',
} as const;

export type FontWeightName = keyof typeof FONTS;

/** Apple HIG type ramp, tuned for Inter's slightly wider metrics. */
export const TYPE_SCALE = {
  largeTitle: {
    fontSize: 32,
    lineHeight: 39,
    letterSpacing: -0.8,
    weight: 'bold',
  },
  title1: { fontSize: 27, lineHeight: 33, letterSpacing: -0.6, weight: 'bold' },
  title2: { fontSize: 22, lineHeight: 28, letterSpacing: -0.4, weight: 'bold' },
  title3: {
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.3,
    weight: 'semibold',
  },
  headline: {
    fontSize: 16,
    lineHeight: 21,
    letterSpacing: -0.2,
    weight: 'semibold',
  },
  body: {
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
    weight: 'regular',
  },
  callout: {
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.15,
    weight: 'regular',
  },
  subhead: {
    fontSize: 14,
    lineHeight: 19,
    letterSpacing: -0.1,
    weight: 'regular',
  },
  footnote: {
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: -0.05,
    weight: 'regular',
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0,
    weight: 'regular',
  },
  caption2: {
    fontSize: 11,
    lineHeight: 13,
    letterSpacing: 0.05,
    weight: 'medium',
  },
} as const satisfies Record<
  string,
  Pick<TextStyle, 'fontSize' | 'lineHeight' | 'letterSpacing'> & {
    weight: FontWeightName;
  }
>;

export type TypeVariant = keyof typeof TYPE_SCALE;

/** 4-pt spacing grid. */
export const SPACING = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
  huge: 44,
} as const;

export const RADII = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  xxl: 30,
  pill: 999,
} as const;

/** Soft, diffuse shadows (Apple style) instead of Material elevation. */
export const SHADOWS = {
  card: {
    boxShadow:
      '0px 1px 2px rgba(11,26,51,0.04), 0px 6px 18px rgba(11,26,51,0.06)',
  },
  raised: {
    boxShadow:
      '0px 2px 6px rgba(11,26,51,0.06), 0px 14px 34px rgba(11,26,51,0.12)',
  },
  floating: { boxShadow: '0px 10px 40px rgba(11,26,51,0.22)' },
  none: {},
} as const satisfies Record<string, ViewStyle>;

export const HIT_SLOP = { top: 10, bottom: 10, left: 10, right: 10 } as const;

export const MOTION = {
  spring: { damping: 18, stiffness: 220, mass: 0.9 },
  springSoft: { damping: 22, stiffness: 140, mass: 1 },
  fast: 160,
  normal: 260,
  slow: 420,
} as const;
