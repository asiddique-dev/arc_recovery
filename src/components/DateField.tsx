import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { CalendarDays } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING } from '../theme/tokens';
import {
  formatLongDate,
  relativeDayPhrase,
  type DateKey,
} from '../utils/dates';
import { AppText } from './AppText';
import { Button } from './Button';
import { CalendarPicker } from './CalendarPicker';
import { PressableScale } from './PressableScale';
import { Sheet } from './Sheet';

export interface QuickDate {
  label: string;
  value: DateKey;
}

export interface DateFieldProps {
  label: string;
  value: DateKey | null | undefined;
  onChange: (value: DateKey) => void;
  quickDates?: QuickDate[];
  minDate?: DateKey;
  maxDate?: DateKey;
  error?: string;
  testID?: string;
}

/** One-tap quick dates plus a calendar sheet for anything else. */
export function DateField({
  label,
  value,
  onChange,
  quickDates = [],
  minDate,
  maxDate,
  error,
  testID,
}: DateFieldProps) {
  const { colors } = useTheme();
  const [isPickerOpen, setPickerOpen] = useState(false);
  const [pending, setPending] = useState<DateKey | null>(value ?? null);

  return (
    <View>
      <AppText
        variant="footnote"
        weight="medium"
        color="secondaryLabel"
        style={styles.label}
      >
        {label}
      </AppText>
      {quickDates.length > 0 ? (
        <View style={styles.quickRow}>
          {quickDates.map(q => {
            const selected = q.value === value;
            return (
              <PressableScale
                key={q.label}
                haptic="selection"
                onPress={() => onChange(q.value)}
                style={[
                  styles.quick,
                  {
                    backgroundColor: selected ? colors.tint : colors.surface,
                    borderColor: selected ? colors.tint : colors.separator,
                  },
                ]}
              >
                <AppText
                  variant="subhead"
                  weight="semibold"
                  tint={selected ? colors.onTint : colors.label}
                >
                  {q.label}
                </AppText>
              </PressableScale>
            );
          })}
        </View>
      ) : null}
      <PressableScale
        testID={testID}
        haptic="selection"
        activeScale={0.985}
        onPress={() => {
          setPending(value ?? null);
          setPickerOpen(true);
        }}
        style={[
          styles.field,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.red : 'transparent',
          },
        ]}
      >
        <CalendarDays size={18} color={colors.tint} strokeWidth={2.2} />
        <View style={styles.fieldText}>
          <AppText variant="body" color={value ? 'label' : 'tertiaryLabel'}>
            {value ? formatLongDate(value) : 'Pick a date'}
          </AppText>
          {value ? (
            <AppText variant="caption" color="secondaryLabel">
              {relativeDayPhrase(value).replace('due ', '')}
            </AppText>
          ) : null}
        </View>
      </PressableScale>
      {error ? (
        <AppText variant="footnote" color="red" style={styles.error}>
          {error}
        </AppText>
      ) : null}

      <Sheet
        visible={isPickerOpen}
        onClose={() => setPickerOpen(false)}
        title={label}
      >
        <CalendarPicker
          value={pending}
          onChange={setPending}
          minDate={minDate}
          maxDate={maxDate}
        />
        <Button
          title="Done"
          disabled={!pending}
          style={styles.done}
          onPress={() => {
            if (pending) {
              onChange(pending);
            }
            setPickerOpen(false);
          }}
        />
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: 6, marginLeft: SPACING.xs },
  quickRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  quick: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    minHeight: 54,
    paddingHorizontal: SPACING.md + 2,
    borderRadius: RADII.md,
    borderWidth: 1.5,
  },
  fieldText: { flex: 1 },
  error: { marginTop: 6, marginLeft: SPACING.xs },
  done: { marginTop: SPACING.lg },
});
