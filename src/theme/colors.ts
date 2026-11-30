/**
 * Semantic palette modelled on Apple's system colors (HIG), with the ARC brand
 * blue as the tint. Components must only reference these semantic names so
 * light/dark mode stays a pure palette swap.
 */
export interface Palette {
  tint: string;
  tintPressed: string;
  tintSoft: string;
  onTint: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  label: string;
  secondaryLabel: string;
  tertiaryLabel: string;
  quaternaryLabel: string;
  separator: string;
  fill: string;
  fillStrong: string;
  overlay: string;
  chrome: string;
  green: string;
  orange: string;
  red: string;
  yellow: string;
  teal: string;
  indigo: string;
  purple: string;
  pink: string;
  mint: string;
  gray: string;
  shadow: string;
}

const brand = {
  blue: '#0A64F5',
  blueDark: '#3B86FF',
};

export const lightPalette: Palette = {
  tint: brand.blue,
  tintPressed: '#0852C9',
  tintSoft: 'rgba(10,100,245,0.10)',
  onTint: '#FFFFFF',
  background: '#F2F2F7',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F7F7FA',
  label: '#0B0B0F',
  secondaryLabel: 'rgba(60,60,67,0.64)',
  tertiaryLabel: 'rgba(60,60,67,0.36)',
  quaternaryLabel: 'rgba(60,60,67,0.18)',
  separator: 'rgba(60,60,67,0.16)',
  fill: 'rgba(120,120,128,0.10)',
  fillStrong: 'rgba(120,120,128,0.18)',
  overlay: 'rgba(0,0,0,0.38)',
  chrome: 'rgba(249,249,251,0.98)',
  green: '#28B463',
  orange: '#FF9500',
  red: '#FF3B30',
  yellow: '#E0A000',
  teal: '#30B0C7',
  indigo: '#5856D6',
  purple: '#AF52DE',
  pink: '#FF2D55',
  mint: '#00B8A9',
  gray: '#8E8E93',
  shadow: '#0B1A33',
};

export const darkPalette: Palette = {
  tint: brand.blueDark,
  tintPressed: '#2F74E6',
  tintSoft: 'rgba(59,134,255,0.18)',
  onTint: '#FFFFFF',
  background: '#000000',
  surface: '#1C1C1E',
  surfaceElevated: '#2C2C2E',
  surfaceMuted: '#151517',
  label: '#FFFFFF',
  secondaryLabel: 'rgba(235,235,245,0.62)',
  tertiaryLabel: 'rgba(235,235,245,0.32)',
  quaternaryLabel: 'rgba(235,235,245,0.18)',
  separator: 'rgba(84,84,88,0.55)',
  fill: 'rgba(120,120,128,0.22)',
  fillStrong: 'rgba(120,120,128,0.34)',
  overlay: 'rgba(0,0,0,0.6)',
  chrome: 'rgba(22,22,24,0.98)',
  green: '#30D158',
  orange: '#FF9F0A',
  red: '#FF453A',
  yellow: '#FFD60A',
  teal: '#40C8E0',
  indigo: '#5E5CE6',
  purple: '#BF5AF2',
  pink: '#FF375F',
  mint: '#63E6E2',
  gray: '#98989D',
  shadow: '#000000',
};

export type ColorName = keyof Palette;

/** Adds alpha to a #RRGGBB hex color. */
export function withAlpha(hex: string, alpha: number): string {
  if (!hex.startsWith('#') || hex.length !== 7) {
    return hex;
  }
  const value = Math.round(Math.min(1, Math.max(0, alpha)) * 255)
    .toString(16)
    .padStart(2, '0');
  return `${hex}${value}`;
}
