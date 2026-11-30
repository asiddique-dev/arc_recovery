import React from 'react';
import {
  View,
  type StyleProp,
  type ViewProps,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING } from '../theme/tokens';
import { PressableScale } from './PressableScale';

export interface CardProps extends ViewProps {
  padded?: boolean;
  elevated?: boolean;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  radius?: number;
}

export function Card({
  padded = true,
  elevated = true,
  onPress,
  style,
  radius = RADII.lg,
  children,
  ...rest
}: CardProps) {
  const { colors, shadows } = useTheme();
  const cardStyle: StyleProp<ViewStyle> = [
    {
      backgroundColor: colors.surface,
      borderRadius: radius,
      padding: padded ? SPACING.lg : 0,
    },
    elevated ? shadows.card : null,
    style,
  ];
  if (onPress) {
    return (
      <PressableScale
        onPress={onPress}
        haptic="selection"
        activeScale={0.985}
        style={cardStyle}
        {...rest}
      >
        {children}
      </PressableScale>
    );
  }
  return (
    <View style={cardStyle} {...rest}>
      {children}
    </View>
  );
}
