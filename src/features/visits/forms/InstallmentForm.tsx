import React, { useMemo } from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { AppText } from '../../../components/AppText';
import { Card } from '../../../components/Card';
import { DateField } from '../../../components/DateField';
import { Stepper } from '../../../components/Stepper';
import { TextField } from '../../../components/TextField';
import { Divider } from '../../../components/Misc';
import { useTheme } from '../../../theme/ThemeProvider';
import { SPACING } from '../../../theme/tokens';
import { FIELD_RULES } from '../../../config/env';
import { buildInstallmentSchedule } from '../../../domain/installments';
import { addDaysKey, formatShortDate, todayKey } from '../../../utils/dates';
import { formatPKR, parseAmount } from '../../../utils/format';
import { digitsOnly, type OutcomeFormProps } from './form-types';

const DEFAULT_COUNT = 3;

export function InstallmentForm({
  draft,
  account,
  errors,
  setFields,
}: OutcomeFormProps) {
  const { colors } = useTheme();
  const today = todayKey();
  const total = account.outstanding.total;
  const count = draft.fields.count ?? DEFAULT_COUNT;
  const down = parseAmount(draft.fields.downPayment ?? '') || 0;

  const schedule = useMemo(
    () =>
      draft.fields.firstDueDate
        ? buildInstallmentSchedule({
            totalAmount: total,
            downPayment: Math.min(down, total),
            count,
            firstDueDate: draft.fields.firstDueDate,
          })
        : [],
    [draft.fields.firstDueDate, total, down, count],
  );

  return (
    <View style={styles.root}>
      <Card style={styles.summary}>
        <AppText
          variant="footnote"
          weight="semibold"
          color="secondaryLabel"
          uppercase
        >
          Total to schedule
        </AppText>
        <AppText variant="title1" tabular>
          {formatPKR(total)}
        </AppText>
      </Card>

      <TextField
        testID="installment-down"
        label="Down payment today (optional)"
        prefix="Rs"
        placeholder="0"
        keyboardType="number-pad"
        value={draft.fields.downPayment ?? ''}
        onChangeText={t => setFields({ downPayment: digitsOnly(t) })}
        error={errors.downPayment}
      />

      <View style={styles.stepperRow}>
        <View style={styles.flex}>
          <AppText variant="headline">Monthly installments</AppText>
          <AppText variant="footnote" color="secondaryLabel">
            {FIELD_RULES.MIN_INSTALLMENTS}–{FIELD_RULES.MAX_INSTALLMENTS} months
          </AppText>
        </View>
        <Stepper
          value={count}
          min={FIELD_RULES.MIN_INSTALLMENTS}
          max={FIELD_RULES.MAX_INSTALLMENTS}
          onChange={next => setFields({ count: next })}
        />
      </View>

      <DateField
        testID="installment-first-date"
        label="First installment due"
        value={draft.fields.firstDueDate}
        onChange={firstDueDate => setFields({ firstDueDate })}
        quickDates={[
          { label: 'In 1 week', value: addDaysKey(today, 7) },
          { label: 'In 2 weeks', value: addDaysKey(today, 14) },
          { label: 'In 1 month', value: addDaysKey(today, 30) },
        ]}
        minDate={addDaysKey(today, 1)}
        maxDate={addDaysKey(today, 45)}
        error={errors.firstDueDate}
      />

      {schedule.length > 0 ? (
        <Card padded={false}>
          <View style={styles.tableHeader}>
            <AppText variant="headline">Schedule preview</AppText>
            <AppText variant="footnote" color="secondaryLabel">
              {formatPKR(schedule[0].amount)}/month
            </AppText>
          </View>
          {down > 0 ? (
            <>
              <Divider />
              <View style={styles.tableRow}>
                <AppText variant="subhead" color="secondaryLabel">
                  Down payment · Today
                </AppText>
                <AppText variant="subhead" weight="semibold" tabular>
                  {formatPKR(down)}
                </AppText>
              </View>
            </>
          ) : null}
          {schedule.map(line => (
            <View key={line.index}>
              <Divider inset={SPACING.lg} />
              <View style={styles.tableRow}>
                <AppText variant="subhead" color="secondaryLabel">
                  #{line.index} · {formatShortDate(line.dueDate)}
                </AppText>
                <AppText variant="subhead" weight="semibold" tabular>
                  {formatPKR(line.amount)}
                </AppText>
              </View>
            </View>
          ))}
        </Card>
      ) : null}

      <Card style={styles.consent}>
        <View style={styles.flex}>
          <AppText variant="headline">Customer agrees to this plan</AppText>
          <AppText
            variant="footnote"
            color={errors.consent ? 'red' : 'secondaryLabel'}
          >
            {errors.consent ??
              'Plan is submitted as “Requested” and needs office approval.'}
          </AppText>
        </View>
        <Switch
          testID="installment-consent"
          value={draft.fields.consent === true}
          onValueChange={consent => setFields({ consent })}
          trackColor={{ true: colors.green, false: colors.fillStrong }}
          thumbColor="#FFFFFF"
        />
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.xl },
  flex: { flex: 1, gap: 2 },
  summary: { gap: 2 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  tableHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  tableRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  consent: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
});
