import React from 'react';
import { StyleSheet, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { withAlpha } from '../theme/colors';
import { RADII, SPACING } from '../theme/tokens';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export interface TagProps {
  label: string;
  color: string;
  icon?: LucideIcon;
  size?: 'sm' | 'md';
  solid?: boolean;
}

/** Small colored status pill (read-only). */
export function Tag({
  label,
  color,
  icon: Icon,
  size = 'sm',
  solid,
}: TagProps) {
  return (
    <View
      style={[
        styles.tag,
        size === 'md' && styles.tagMd,
        { backgroundColor: solid ? color : withAlpha(color, 0.14) },
      ]}
    >
      {Icon ? (
        <Icon
          size={size === 'md' ? 14 : 12}
          color={solid ? '#FFFFFF' : color}
          strokeWidth={2.4}
        />
      ) : null}
      <AppText
        variant={size === 'md' ? 'footnote' : 'caption2'}
        weight="semibold"
        tint={solid ? '#FFFFFF' : color}
      >
        {label}
      </AppText>
    </View>
  );
}

export interface ChoiceChipsProps<T extends string> {
  options: readonly { value: T; label: string }[];
  value: T | null | undefined;
  onChange: (value: T) => void;
  error?: string;
  testIDPrefix?: string;
}

/** Single-select chip group (replaces dropdowns; one tap per choice). */
export function ChoiceChips<T extends string>({
  options,
  value,
  onChange,
  error,
  testIDPrefix,
}: ChoiceChipsProps<T>) {
  const { colors } = useTheme();
  return (
    <View>
      <View style={styles.wrap}>
        {options.map(option => {
          const selected = option.value === value;
          return (
            <PressableScale
              key={option.value}
              testID={
                testIDPrefix ? `${testIDPrefix}-${option.value}` : undefined
              }
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              haptic="selection"
              onPress={() => onChange(option.value)}
              style={[
                styles.choice,
                {
                  backgroundColor: selected ? colors.tint : colors.surface,
                  borderColor: selected
                    ? colors.tint
                    : error
                    ? colors.red
                    : colors.separator,
                },
              ]}
            >
              <AppText
                variant="subhead"
                weight={selected ? 'semibold' : 'medium'}
                tint={selected ? colors.onTint : colors.label}
              >
                {option.label}
              </AppText>
            </PressableScale>
          );
        })}
      </View>
      {error ? (
        <AppText variant="footnote" color="red" style={styles.error}>
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.pill,
    alignSelf: 'flex-start',
  },
  tagMd: { paddingHorizontal: 10, paddingVertical: 5 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm },
  choice: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  error: { marginTop: SPACING.xs },
});
