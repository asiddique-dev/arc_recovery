import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING } from '../theme/tokens';
import { fromDateKey, todayKey, toDateKey, type DateKey } from '../utils/dates';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export interface CalendarPickerProps {
  value: DateKey | null;
  onChange: (value: DateKey) => void;
  minDate?: DateKey;
  maxDate?: DateKey;
}

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
const WEEK_OPTIONS = { weekStartsOn: 1 as const };

/** Inline month grid in the style of the iOS 14+ date picker. */
export function CalendarPicker({
  value,
  onChange,
  minDate,
  maxDate,
}: CalendarPickerProps) {
  const { colors } = useTheme();
  const [month, setMonth] = useState(() =>
    startOfMonth(fromDateKey(value ?? todayKey())),
  );
  const today = todayKey();

  const days = useMemo(
    () =>
      eachDayOfInterval({
        start: startOfWeek(startOfMonth(month), WEEK_OPTIONS),
        end: endOfWeek(endOfMonth(month), WEEK_OPTIONS),
      }),
    [month],
  );

  const canGoBack = !minDate || startOfMonth(month) > fromDateKey(minDate);
  const canGoForward = !maxDate || endOfMonth(month) < fromDateKey(maxDate);

  return (
    <View>
      <View style={styles.header}>
        <AppText variant="headline">{format(month, 'MMMM yyyy')}</AppText>
        <View style={styles.nav}>
          <PressableScale
            accessibilityLabel="Previous month"
            disabled={!canGoBack}
            haptic="selection"
            onPress={() => setMonth(m => addMonths(m, -1))}
            style={styles.navButton}
          >
            <ChevronLeft size={22} color={colors.tint} strokeWidth={2.4} />
          </PressableScale>
          <PressableScale
            accessibilityLabel="Next month"
            disabled={!canGoForward}
            haptic="selection"
            onPress={() => setMonth(m => addMonths(m, 1))}
            style={styles.navButton}
          >
            <ChevronRight size={22} color={colors.tint} strokeWidth={2.4} />
          </PressableScale>
        </View>
      </View>
      <View style={styles.grid}>
        {WEEKDAYS.map((d, i) => (
          <View key={`${d}${i}`} style={styles.cell}>
            <AppText variant="caption2" color="tertiaryLabel" uppercase>
              {d}
            </AppText>
          </View>
        ))}
        {days.map(day => {
          const key = toDateKey(day);
          const inMonth = isSameMonth(day, month);
          const disabled =
            (minDate != null && key < minDate) ||
            (maxDate != null && key > maxDate);
          const selected = key === value;
          const isToday = key === today;
          if (!inMonth) {
            // Fabric on Android ignores `color: transparent`, so render an empty cell.
            return <View key={key} style={styles.cell} />;
          }
          return (
            <View key={key} style={styles.cell}>
              <PressableScale
                accessibilityLabel={format(day, 'd MMMM yyyy')}
                accessibilityState={{ selected, disabled }}
                disabled={disabled}
                haptic="selection"
                onPress={() => onChange(key)}
                style={[
                  styles.day,
                  selected && { backgroundColor: colors.tint },
                ]}
              >
                <AppText
                  variant="callout"
                  weight={selected || isToday ? 'semibold' : 'regular'}
                  tint={
                    selected
                      ? colors.onTint
                      : disabled
                      ? colors.quaternaryLabel
                      : isToday
                      ? colors.tint
                      : colors.label
                  }
                >
                  {format(day, 'd')}
                </AppText>
              </PressableScale>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.sm,
  },
  nav: { flexDirection: 'row', gap: SPACING.xs },
  navButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: RADII.pill,
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: `${100 / 7}%`,
    aspectRatio: 1.05,
    alignItems: 'center',
    justifyContent: 'center',
  },
  day: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
