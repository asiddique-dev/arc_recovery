import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Phone, User } from 'lucide-react-native';
import { AppText } from '../../../components/AppText';
import { ChoiceChips } from '../../../components/Chip';
import { IconTile } from '../../../components/ListGroup';
import { TextField } from '../../../components/TextField';
import { useTheme } from '../../../theme/ThemeProvider';
import { SPACING } from '../../../theme/tokens';
import {
  CONTACT_RELATIONS,
  getOutcome,
  NON_PAYMENT_REASONS,
} from '../../../domain/catalog';
import type {
  Account,
  ContactRelation,
  NonPaymentReason,
  OutcomeCode,
} from '../../../domain/types';
import type { DraftContact, DraftFields, VisitDraft } from '../draft-store';
import type { FieldErrors } from '../visit-validation';
import { outcomeVisual } from '../outcome-meta';
import type { OutcomeFormProps } from '../forms/form-types';
import { PromiseForm } from '../forms/PromiseForm';
import { InstallmentForm } from '../forms/InstallmentForm';
import { AlreadyPaidForm, PaymentCollectedForm } from '../forms/PaymentForms';
import {
  DisputeForm,
  HouseNotFoundForm,
  NobodyHomeForm,
  RefusedForm,
  ShiftedForm,
  WrongLocationForm,
} from '../forms/SimpleForms';

const FORMS: Partial<
  Record<OutcomeCode, React.ComponentType<OutcomeFormProps>>
> = {
  promise_to_pay: PromiseForm,
  installment_plan: InstallmentForm,
  payment_collected: PaymentCollectedForm,
  already_paid: AlreadyPaidForm,
  refused: RefusedForm,
  dispute: DisputeForm,
  nobody_home: NobodyHomeForm,
  house_not_found: HouseNotFoundForm,
  wrong_location: WrongLocationForm,
  shifted_sold: ShiftedForm,
};

interface DetailsStepProps {
  draft: VisitDraft;
  account: Account;
  errors: FieldErrors;
  setFields: (fields: Partial<DraftFields>) => void;
  setContact: (contact: Partial<DraftContact>) => void;
  setReason: (reason: NonPaymentReason) => void;
  setRemarks: (remarks: string) => void;
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <AppText variant="title3">{title}</AppText>
      {children}
    </View>
  );
}

export function DetailsStep({
  draft,
  account,
  errors,
  setFields,
  setContact,
  setReason,
  setRemarks,
}: DetailsStepProps) {
  const { colors } = useTheme();
  if (!draft.outcome) {
    return null;
  }
  const def = getOutcome(draft.outcome);
  const visual = outcomeVisual(draft.outcome, colors);
  const Form = FORMS[draft.outcome];

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <IconTile icon={visual.icon} color={visual.color} size={48} />
        <View style={styles.flex}>
          <AppText variant="title2">{visual.label}</AppText>
          <AppText variant="subhead" color="secondaryLabel">
            {visual.description}
          </AppText>
        </View>
      </View>

      {def.requiresContact ? (
        <Section title="Who did you meet?">
          <ChoiceChips<ContactRelation>
            testIDPrefix="relation"
            options={CONTACT_RELATIONS}
            value={draft.contact.relation}
            onChange={relation => setContact({ relation })}
            error={errors['contact.relation']}
          />
          <TextField
            testID="contact-name"
            icon={User}
            placeholder="Full name"
            autoCapitalize="words"
            value={draft.contact.name}
            onChangeText={name => setContact({ name })}
            error={errors['contact.name']}
          />
          <TextField
            testID="contact-phone"
            icon={Phone}
            placeholder={
              def.requiresPhone
                ? 'Mobile number (required)'
                : 'Mobile number (optional)'
            }
            keyboardType="phone-pad"
            maxLength={13}
            value={draft.contact.phone}
            onChangeText={phone => setContact({ phone })}
            error={errors['contact.phone']}
          />
        </Section>
      ) : null}

      {def.asksReason ? (
        <Section title="Why isn’t the bill being paid?">
          <ChoiceChips<NonPaymentReason>
            testIDPrefix="reason"
            options={NON_PAYMENT_REASONS}
            value={draft.reason}
            onChange={setReason}
            error={errors.reason}
          />
        </Section>
      ) : null}

      {Form ? (
        <Section title="Resolution">
          <Form
            draft={draft}
            account={account}
            errors={errors}
            setFields={setFields}
          />
        </Section>
      ) : null}

      <Section
        title={def.requiresRemarks ? 'Describe what happened' : 'Remarks'}
      >
        <TextField
          testID="remarks"
          placeholder={
            def.requiresRemarks
              ? 'Required — at least 10 characters'
              : 'Anything the office should know (optional)'
          }
          multiline
          maxLength={500}
          value={draft.remarks}
          onChangeText={setRemarks}
          error={errors.remarks}
        />
      </Section>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.xxl },
  flex: { flex: 1, gap: 2 },
  header: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  section: { gap: SPACING.md },
});
