import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../../components/AppText';
import { ChoiceChips } from '../../../components/Chip';
import { DateField } from '../../../components/DateField';
import { SegmentedControl } from '../../../components/SegmentedControl';
import { TextField } from '../../../components/TextField';
import { SPACING } from '../../../theme/tokens';
import { FIELD_RULES } from '../../../config/env';
import { PAYMENT_CHANNELS } from '../../../domain/catalog';
import type { PaymentChannel } from '../../../domain/types';
import { addDaysKey, todayKey } from '../../../utils/dates';
import { formatPKR } from '../../../utils/format';
import {
  digitsOnly,
  futureQuickDates,
  type OutcomeFormProps,
} from './form-types';

export function PromiseForm({
  draft,
  account,
  errors,
  setFields,
}: OutcomeFormProps) {
  const isFull = draft.fields.isFullAmount !== false;
  const today = todayKey();
  return (
    <View style={styles.root}>
      <DateField
        testID="promise-date"
        label="Promised payment date"
        value={draft.fields.promisedDate}
        onChange={promisedDate => setFields({ promisedDate })}
        quickDates={futureQuickDates()}
        minDate={today}
        maxDate={addDaysKey(today, FIELD_RULES.MAX_PROMISE_DAYS)}
        error={errors.promisedDate}
      />
      <View style={styles.block}>
        <AppText
          variant="footnote"
          weight="medium"
          color="secondaryLabel"
          style={styles.label}
        >
          Amount promised
        </AppText>
        <SegmentedControl
          value={isFull ? 'full' : 'partial'}
          onChange={v => setFields({ isFullAmount: v === 'full' })}
          segments={[
            {
              value: 'full',
              label: `Full · ${formatPKR(account.outstanding.total)}`,
            },
            { value: 'partial', label: 'Partial' },
          ]}
        />
        {!isFull ? (
          <TextField
            testID="promise-amount"
            prefix="Rs"
            placeholder="Amount"
            keyboardType="number-pad"
            value={draft.fields.amount ?? ''}
            onChangeText={t => setFields({ amount: digitsOnly(t) })}
            error={errors.amount}
            hint={`Outstanding ${formatPKR(account.outstanding.total)}`}
          />
        ) : null}
      </View>
      <View>
        <AppText
          variant="footnote"
          weight="medium"
          color="secondaryLabel"
          style={styles.label}
        >
          How will they pay?
        </AppText>
        <ChoiceChips<PaymentChannel>
          testIDPrefix="channel"
          options={PAYMENT_CHANNELS}
          value={draft.fields.channel as PaymentChannel | undefined}
          onChange={channel => setFields({ channel })}
          error={errors.channel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.xl },
  block: { gap: SPACING.md },
  label: { marginBottom: 6, marginLeft: SPACING.xs },
});
