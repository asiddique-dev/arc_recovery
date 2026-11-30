import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING } from '../theme/tokens';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export interface StepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  suffix?: string;
}

export function Stepper({ value, min, max, onChange, suffix }: StepperProps) {
  const { colors } = useTheme();
  const canDecrement = value > min;
  const canIncrement = value < max;
  return (
    <View style={styles.row}>
      <PressableScale
        accessibilityLabel="Decrease"
        haptic="selection"
        disabled={!canDecrement}
        onPress={() => onChange(value - 1)}
        style={[styles.button, { backgroundColor: colors.fill }]}
      >
        <Minus size={18} color={colors.label} strokeWidth={2.4} />
      </PressableScale>
      <View style={styles.value}>
        <AppText variant="title2" tabular align="center">
          {value}
        </AppText>
        {suffix ? (
          <AppText variant="caption" color="secondaryLabel" align="center">
            {suffix}
          </AppText>
        ) : null}
      </View>
      <PressableScale
        accessibilityLabel="Increase"
        haptic="selection"
        disabled={!canIncrement}
        onPress={() => onChange(value + 1)}
        style={[styles.button, { backgroundColor: colors.fill }]}
      >
        <Plus size={18} color={colors.label} strokeWidth={2.4} />
      </PressableScale>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.lg },
  button: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { minWidth: 64 },
});
