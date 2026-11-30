import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Check } from 'lucide-react-native';
import { AppText } from '../../../components/AppText';
import { PressableScale } from '../../../components/PressableScale';
import { SectionHeader } from '../../../components/ListGroup';
import { useTheme } from '../../../theme/ThemeProvider';
import { withAlpha } from '../../../theme/colors';
import { RADII, SPACING } from '../../../theme/tokens';
import { OUTCOMES, type OutcomeGroup } from '../../../domain/catalog';
import type { OutcomeCode } from '../../../domain/types';
import { outcomeVisual } from '../outcome-meta';

const GROUPS: { group: OutcomeGroup; title: string }[] = [
  { group: 'met', title: 'Customer met' },
  { group: 'not_met', title: 'Customer not met' },
  { group: 'other', title: 'Something else' },
];

interface OutcomeStepProps {
  value: OutcomeCode | null;
  error?: string;
  onChange: (code: OutcomeCode) => void;
}

export function OutcomeStep({ value, error, onChange }: OutcomeStepProps) {
  const { colors, shadows } = useTheme();
  let index = 0;
  return (
    <View style={styles.root}>
      <View>
        <AppText variant="title2">What happened?</AppText>
        <AppText
          variant="subhead"
          color={error ? 'red' : 'secondaryLabel'}
          style={styles.subtitle}
        >
          {error ??
            'Choose the result of this visit. You’ll add the details next.'}
        </AppText>
      </View>
      {GROUPS.map(({ group, title }) => (
        <View key={group}>
          <SectionHeader title={title} />
          <View style={styles.grid}>
            {OUTCOMES.filter(o => o.group === group).map(outcome => {
              const visual = outcomeVisual(outcome.code, colors);
              const selected = value === outcome.code;
              const Icon = visual.icon;
              const delay = index++ * 35;
              return (
                <Animated.View
                  key={outcome.code}
                  entering={FadeInDown.delay(delay).duration(350)}
                  style={styles.cell}
                >
                  <PressableScale
                    testID={`outcome-${outcome.code}`}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    haptic="selection"
                    onPress={() => onChange(outcome.code)}
                    style={[
                      styles.tile,
                      {
                        backgroundColor: selected
                          ? withAlpha(visual.color, 0.12)
                          : colors.surface,
                        borderColor: selected ? visual.color : 'transparent',
                      },
                      !selected && shadows.card,
                    ]}
                  >
                    <View
                      style={[styles.icon, { backgroundColor: visual.color }]}
                    >
                      <Icon size={20} color="#FFFFFF" strokeWidth={2.3} />
                    </View>
                    <AppText
                      variant="headline"
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.8}
                    >
                      {visual.label}
                    </AppText>
                    <AppText
                      variant="caption"
                      color="secondaryLabel"
                      numberOfLines={2}
                    >
                      {visual.description}
                    </AppText>
                    {selected ? (
                      <View
                        style={[
                          styles.check,
                          { backgroundColor: visual.color },
                        ]}
                      >
                        <Check size={12} color="#FFFFFF" strokeWidth={3.4} />
                      </View>
                    ) : null}
                  </PressableScale>
                </Animated.View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.xl },
  subtitle: { marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
  cell: { width: '47.8%' },
  tile: {
    borderRadius: RADII.lg,
    padding: SPACING.md + 2,
    gap: 6,
    borderWidth: 2,
    minHeight: 128,
  },
  icon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  check: {
    position: 'absolute',
    top: 10,
    right: 10,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
