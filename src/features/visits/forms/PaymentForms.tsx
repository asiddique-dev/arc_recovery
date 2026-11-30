import React from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../../components/AppText';
import { Card } from '../../../components/Card';
import { ChoiceChips } from '../../../components/Chip';
import { DateField } from '../../../components/DateField';
import { TextField } from '../../../components/TextField';
import { useTheme } from '../../../theme/ThemeProvider';
import { SPACING } from '../../../theme/tokens';
import { PAYMENT_CHANNELS, PAYMENT_MODES } from '../../../domain/catalog';
import type { PaymentChannel, PaymentMode } from '../../../domain/types';
import { addDaysKey, todayKey } from '../../../utils/dates';
import { formatPKR, parseAmount } from '../../../utils/format';
import { digitsOnly, type OutcomeFormProps } from './form-types';

function Label({ children }: { children: string }) {
  return (
    <AppText
      variant="footnote"
      weight="medium"
      color="secondaryLabel"
      style={styles.label}
    >
      {children}
    </AppText>
  );
}

export function PaymentCollectedForm({
  draft,
  account,
  errors,
  setFields,
}: OutcomeFormProps) {
  const { colors } = useTheme();
  const total = account.outstanding.total;
  const amount = parseAmount(draft.fields.amount ?? '');
  const remaining = Number.isFinite(amount)
    ? Math.max(0, total - amount)
    : total;
  return (
    <View style={styles.root}>
      <TextField
        testID="collected-amount"
        label="Amount collected"
        prefix="Rs"
        placeholder="0"
        keyboardType="number-pad"
        value={draft.fields.amount ?? ''}
        onChangeText={t => setFields({ amount: digitsOnly(t) })}
        error={errors.amount}
      />
      <Card style={styles.balance}>
        <View style={styles.flex}>
          <AppText variant="footnote" color="secondaryLabel">
            Outstanding
          </AppText>
          <AppText variant="headline" tabular>
            {formatPKR(total)}
          </AppText>
        </View>
        <View style={styles.flex}>
          <AppText variant="footnote" color="secondaryLabel">
            Balance after payment
          </AppText>
          <AppText
            variant="headline"
            tabular
            tint={remaining === 0 ? colors.green : colors.orange}
          >
            {formatPKR(remaining)}
          </AppText>
        </View>
      </Card>
      <View>
        <Label>Payment mode</Label>
        <ChoiceChips<PaymentMode>
          testIDPrefix="mode"
          options={PAYMENT_MODES}
          value={draft.fields.mode as PaymentMode | undefined}
          onChange={mode => setFields({ mode })}
          error={errors.mode}
        />
      </View>
      <TextField
        testID="collected-reference"
        label="Receipt / reference no."
        placeholder="e.g. RCPT-00451"
        autoCapitalize="characters"
        value={draft.fields.reference ?? ''}
        onChangeText={reference => setFields({ reference })}
        error={errors.reference}
      />
    </View>
  );
}

export function AlreadyPaidForm({
  draft,
  errors,
  setFields,
}: OutcomeFormProps) {
  const today = todayKey();
  return (
    <View style={styles.root}>
      <DateField
        label="Date paid"
        value={draft.fields.paidDate}
        onChange={paidDate => setFields({ paidDate })}
        quickDates={[
          { label: 'Today', value: today },
          { label: 'Yesterday', value: addDaysKey(today, -1) },
          { label: 'Last week', value: addDaysKey(today, -7) },
        ]}
        minDate={addDaysKey(today, -180)}
        maxDate={today}
        error={errors.paidDate}
      />
      <TextField
        label="Amount paid"
        prefix="Rs"
        placeholder="0"
        keyboardType="number-pad"
        value={draft.fields.amount ?? ''}
        onChangeText={t => setFields({ amount: digitsOnly(t) })}
        error={errors.amount}
      />
      <View>
        <Label>Paid at</Label>
        <ChoiceChips<PaymentChannel>
          options={PAYMENT_CHANNELS}
          value={draft.fields.channel as PaymentChannel | undefined}
          onChange={channel => setFields({ channel })}
          error={errors.channel}
        />
      </View>
      <TextField
        label="Receipt / transaction ID"
        placeholder="As printed on the receipt"
        autoCapitalize="characters"
        value={draft.fields.reference ?? ''}
        onChangeText={reference => setFields({ reference })}
        error={errors.reference}
        hint="Tip: add a photo of the receipt in the Photos step. The office will verify this payment."
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.xl },
  flex: { flex: 1, gap: 2 },
  label: { marginBottom: 6, marginLeft: SPACING.xs },
  balance: { flexDirection: 'row', gap: SPACING.md },
});
