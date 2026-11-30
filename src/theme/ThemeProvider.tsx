import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme, type ViewStyle } from 'react-native';
import { darkPalette, lightPalette, type Palette } from './colors';
import { SHADOWS } from './tokens';

export interface Theme {
  colors: Palette;
  isDark: boolean;
  shadows: Record<keyof typeof SHADOWS, ViewStyle>;
}

const ThemeContext = createContext<Theme>({
  colors: lightPalette,
  isDark: false,
  shadows: SHADOWS,
});

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';
  const theme = useMemo<Theme>(
    () => ({
      colors: isDark ? darkPalette : lightPalette,
      isDark,
      // Shadows are invisible on black; drop them in dark mode and rely on surface contrast.
      shadows: isDark
        ? { card: {}, raised: {}, floating: SHADOWS.floating, none: {} }
        : SHADOWS,
    }),
    [isDark],
  );
  return (
    <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): Theme {
  return useContext(ThemeContext);
}
