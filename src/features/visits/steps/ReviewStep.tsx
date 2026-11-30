import React, { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '../../../components/AppText';
import { SPACING } from '../../../theme/tokens';
import { getOutcome } from '../../../domain/catalog';
import type { Account, Agent, SignatureData } from '../../../domain/types';
import type { VisitDraft } from '../draft-store';
import { assembleVisit, validateDetails } from '../visit-validation';
import { SignaturePad } from '../SignaturePad';
import { VisitSummary } from '../VisitSummary';

interface ReviewStepProps {
  draft: VisitDraft;
  account: Account;
  agent: Agent;
  error?: string;
  onSignature: (signature: SignatureData | null) => void;
  onDrawingChange: (isDrawing: boolean) => void;
}

export function ReviewStep({
  draft,
  account,
  agent,
  error,
  onSignature,
  onDrawingChange,
}: ReviewStepProps) {
  const preview = useMemo(() => {
    const { details } = validateDetails(draft, account);
    return details && draft.location
      ? assembleVisit(draft, account, agent, details, draft.location)
      : null;
  }, [draft, account, agent]);

  if (!preview || !draft.outcome) {
    return (
      <AppText variant="callout" color="secondaryLabel">
        Some details are incomplete. Go back and complete the previous steps.
      </AppText>
    );
  }

  const needsSignature = getOutcome(draft.outcome).requiresSignature;

  return (
    <View style={styles.root}>
      <View>
        <AppText variant="title2">Review & submit</AppText>
        <AppText
          variant="subhead"
          color="secondaryLabel"
          style={styles.subtitle}
        >
          Check everything with the customer before submitting.
        </AppText>
      </View>
      <VisitSummary visit={preview} isPreview />
      {needsSignature ? (
        <SignaturePad
          value={draft.signature}
          onChange={onSignature}
          onDrawingChange={onDrawingChange}
          error={error}
          signerName={draft.contact.name.trim()}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: SPACING.xl },
  subtitle: { marginTop: 4 },
});
