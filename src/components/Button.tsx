import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING } from '../theme/tokens';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Variant =
  | 'primary'
  | 'tinted'
  | 'secondary'
  | 'plain'
  | 'destructive'
  | 'success';
type Size = 'lg' | 'md' | 'sm';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: Variant;
  size?: Size;
  icon?: LucideIcon;
  iconPosition?: 'left' | 'right';
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

const HEIGHTS: Record<Size, number> = { lg: 54, md: 46, sm: 36 };

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon: Icon,
  iconPosition = 'left',
  loading,
  disabled,
  fullWidth = true,
  style,
  testID,
}: ButtonProps) {
  const { colors } = useTheme();
  const palette: Record<Variant, { bg: string; fg: string }> = {
    primary: { bg: colors.tint, fg: colors.onTint },
    tinted: { bg: colors.tintSoft, fg: colors.tint },
    secondary: { bg: colors.fill, fg: colors.label },
    plain: { bg: 'transparent', fg: colors.tint },
    destructive: { bg: colors.red, fg: '#FFFFFF' },
    success: { bg: colors.green, fg: '#FFFFFF' },
  };
  const { bg, fg } = palette[variant];
  const iconSize = size === 'sm' ? 16 : 19;

  return (
    <PressableScale
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      haptic={variant === 'plain' ? 'selection' : 'light'}
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        styles.base,
        {
          height: HEIGHTS[size],
          backgroundColor: bg,
          borderRadius: size === 'sm' ? RADII.pill : RADII.md,
          paddingHorizontal: size === 'sm' ? SPACING.md : SPACING.xl,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <View style={[styles.row, iconPosition === 'right' && styles.reverse]}>
          {Icon ? <Icon size={iconSize} color={fg} strokeWidth={2.2} /> : null}
          <AppText
            variant={size === 'sm' ? 'subhead' : 'headline'}
            weight="semibold"
            tint={fg}
          >
            {title}
          </AppText>
        </View>
      )}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: { alignItems: 'center', justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  reverse: { flexDirection: 'row-reverse' },
});
