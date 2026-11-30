import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import type { ColorName } from '../theme/colors';
import {
  FONTS,
  TYPE_SCALE,
  type FontWeightName,
  type TypeVariant,
} from '../theme/tokens';

export interface AppTextProps extends TextProps {
  variant?: TypeVariant;
  color?: ColorName;
  /** Raw color override (e.g. on gradients). */
  tint?: string;
  weight?: FontWeightName;
  align?: TextStyle['textAlign'];
  /** Monospaced digits so numbers don't jitter while counting/updating. */
  tabular?: boolean;
  uppercase?: boolean;
}

export function AppText({
  variant = 'body',
  color = 'label',
  tint,
  weight,
  align,
  tabular,
  uppercase,
  style,
  ...rest
}: AppTextProps) {
  const { colors } = useTheme();
  const scale = TYPE_SCALE[variant];
  return (
    <Text
      allowFontScaling
      maxFontSizeMultiplier={1.4}
      {...rest}
      style={[
        {
          fontFamily: FONTS[weight ?? scale.weight],
          fontSize: scale.fontSize,
          lineHeight: scale.lineHeight,
          letterSpacing: uppercase ? 0.6 : scale.letterSpacing,
          color: tint ?? colors[color],
          textAlign: align,
          fontVariant: tabular ? ['tabular-nums'] : undefined,
          textTransform: uppercase ? 'uppercase' : undefined,
        },
        style,
      ]}
    />
  );
}
