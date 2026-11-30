import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  withSpring,
} from 'react-native-reanimated';
import { AppText } from '../../components/AppText';
import { useTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../theme/tokens';
import { WIZARD_STEPS } from './draft-store';

function Segment({ state }: { state: 'done' | 'active' | 'todo' }) {
  const { colors } = useTheme();
  const fill = useAnimatedStyle(() => ({
    transform: [
      {
        scaleX: withSpring(state === 'todo' ? 0 : 1, {
          damping: 20,
          stiffness: 180,
        }),
      },
    ],
  }));
  return (
    <View style={[styles.segment, { backgroundColor: colors.fillStrong }]}>
      <Animated.View
        style={[
          styles.fill,
          { backgroundColor: state === 'done' ? colors.green : colors.tint },
          fill,
        ]}
      />
    </View>
  );
}

export function StepIndicator({ step }: { step: number }) {
  return (
    <View style={styles.root}>
      <View style={styles.segments}>
        {WIZARD_STEPS.map((_, i) => (
          <Segment
            key={i}
            state={i < step ? 'done' : i === step ? 'active' : 'todo'}
          />
        ))}
      </View>
      <AppText variant="caption" weight="semibold" color="secondaryLabel">
        STEP {step + 1} OF {WIZARD_STEPS.length} ·{' '}
        {WIZARD_STEPS[step].toUpperCase()}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.sm },
  segments: { flexDirection: 'row', gap: 6 },
  segment: { flex: 1, height: 5, borderRadius: 3, overflow: 'hidden' },
  fill: {
    height: '100%',
    width: '100%',
    borderRadius: 3,
    transformOrigin: 'left',
  },
});
