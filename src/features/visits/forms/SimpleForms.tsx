import React from 'react';
import { StyleSheet, Switch, View } from 'react-native';
import { AppText } from '../../../components/AppText';
import { Card } from '../../../components/Card';
import { ChoiceChips } from '../../../components/Chip';
import { DateField } from '../../../components/DateField';
import { TextField } from '../../../components/TextField';
import { useTheme } from '../../../theme/ThemeProvider';
import { SPACING } from '../../../theme/tokens';
import { FIELD_RULES } from '../../../config/env';
import {
  DISPUTE_TYPES,
  HOUSE_NOT_FOUND_REASONS,
  NOBODY_HOME_REASONS,
  REFUSAL_ACTIONS,
  SHIFTED_REASONS,
  WRONG_LOCATION_ISSUES,
  type Option,
} from '../../../domain/catalog';
import { addDaysKey, todayKey } from '../../../utils/dates';
import { futureQuickDates, type OutcomeFormProps } from './form-types';

interface ChoiceFieldProps<T extends string> {
  label: string;
  options: readonly Option<T>[];
  value: string | undefined;
  error?: string;
  onChange: (value: T) => void;
  testIDPrefix?: string;
}

function ChoiceField<T extends string>({
  label,
  options,
  value,
  error,
  onChange,
  testIDPrefix,
}: ChoiceFieldProps<T>) {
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
      <ChoiceChips<T>
        options={options}
        value={value as T | undefined}
        onChange={onChange}
        error={error}
        testIDPrefix={testIDPrefix}
      />
    </View>
  );
}

export function RefusedForm({ draft, errors, setFields }: OutcomeFormProps) {
  return (
    <ChoiceField
      label="Recommended next action"
      options={REFUSAL_ACTIONS}
      value={draft.fields.recommendedAction}
      error={errors.recommendedAction}
      onChange={recommendedAction => setFields({ recommendedAction })}
      testIDPrefix="action"
    />
  );
}

export function DisputeForm({ draft, errors, setFields }: OutcomeFormProps) {
  return (
    <View style={styles.root}>
      <ChoiceField
        label="Type of complaint"
        options={DISPUTE_TYPES}
        value={draft.fields.disputeType}
        error={errors.disputeType}
        onChange={disputeType => setFields({ disputeType })}
      />
      <TextField
        label="Complaint details"
        placeholder="What exactly does the customer dispute?"
        multiline
        value={draft.fields.description ?? ''}
        onChangeText={description => setFields({ description })}
        error={errors.description}
        hint="A complaint ticket is raised for the billing team."
      />
    </View>
  );
}

export function NobodyHomeForm({ draft, errors, setFields }: OutcomeFormProps) {
  const { colors } = useTheme();
  const today = todayKey();
  return (
    <View style={styles.root}>
      <ChoiceField
        label="What did you find?"
        options={NOBODY_HOME_REASONS}
        value={draft.fields.subReason}
        error={errors.subReason}
        onChange={subReason => setFields({ subReason })}
        testIDPrefix="nobody"
      />
      <DateField
        testID="revisit-date"
        label="Revisit on"
        value={draft.fields.revisitDate}
        onChange={revisitDate => setFields({ revisitDate })}
        quickDates={futureQuickDates().slice(0, 3)}
        minDate={today}
        maxDate={addDaysKey(today, FIELD_RULES.MAX_REVISIT_DAYS)}
        error={errors.revisitDate}
      />
      <Card style={styles.switchRow}>
        <View style={styles.flex}>
          <AppText variant="headline">Notice left at the door</AppText>
          <AppText variant="footnote" color="secondaryLabel">
            A visit slip with the dues and contact number
          </AppText>
        </View>
        <Switch
          value={draft.fields.noticeLeft === true}
          onValueChange={noticeLeft => setFields({ noticeLeft })}
          trackColor={{ true: colors.green, false: colors.fillStrong }}
          thumbColor="#FFFFFF"
        />
      </Card>
    </View>
  );
}

export function HouseNotFoundForm({
  draft,
  errors,
  setFields,
}: OutcomeFormProps) {
  return (
    <ChoiceField
      label="What is at this location?"
      options={HOUSE_NOT_FOUND_REASONS}
      value={draft.fields.subReason}
      error={errors.subReason}
      onChange={subReason => setFields({ subReason })}
      testIDPrefix="nohouse"
    />
  );
}

export function WrongLocationForm({
  draft,
  errors,
  setFields,
}: OutcomeFormProps) {
  return (
    <View style={styles.root}>
      <ChoiceField
        label="What’s wrong?"
        options={WRONG_LOCATION_ISSUES}
        value={draft.fields.issue}
        error={errors.issue}
        onChange={issue => setFields({ issue })}
      />
      <TextField
        label="Correct address"
        placeholder="House no., street, area"
        multiline
        value={draft.fields.correctedAddress ?? ''}
        onChangeText={correctedAddress => setFields({ correctedAddress })}
        error={errors.correctedAddress}
        hint="Your pinned location is submitted as the corrected location."
      />
    </View>
  );
}

export function ShiftedForm({ draft, errors, setFields }: OutcomeFormProps) {
  return (
    <View style={styles.root}>
      <ChoiceField
        label="What changed?"
        options={SHIFTED_REASONS}
        value={draft.fields.subReason}
        error={errors.subReason}
        onChange={subReason => setFields({ subReason })}
      />
      <TextField
        label="Current occupant name (optional)"
        placeholder="Who lives here now?"
        value={draft.fields.occupantName ?? ''}
        onChangeText={occupantName => setFields({ occupantName })}
      />
      <TextField
        label="Occupant mobile (optional)"
        placeholder="03XX-XXXXXXX"
        keyboardType="phone-pad"
        value={draft.fields.occupantPhone ?? ''}
        onChangeText={occupantPhone => setFields({ occupantPhone })}
        error={errors.occupantPhone}
      />
      <TextField
        label="Forwarding contact / new address (optional)"
        placeholder="Where can the customer be reached?"
        value={draft.fields.forwardingContact ?? ''}
        onChangeText={forwardingContact => setFields({ forwardingContact })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.xl },
  flex: { flex: 1, gap: 2 },
  label: { marginBottom: 6, marginLeft: SPACING.xs },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
});
