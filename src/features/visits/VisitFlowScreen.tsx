import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { FadeIn, SlideInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { ArrowLeft, ArrowRight, Check, X } from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { PressableScale } from '../../components/PressableScale';
import { ConfirmSheet } from '../../components/Sheet';
import { EmptyState } from '../../components/Feedback';
import { toast } from '../../components/Toast';
import { useTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../theme/tokens';
import { haptics } from '../../services/haptics';
import { logger } from '../../services/logger';
import { uuidV4 } from '../../utils/ids';
import type { OutcomeCode } from '../../domain/types';
import type { RootScreenProps } from '../../app/navigation/types';
import { useAgent } from '../auth/auth-store';
import { useAccountView } from '../accounts/use-accounts';
import { useOutboxStore } from '../sync/outbox-store';
import { syncNow } from '../sync/sync-service';
import { useDraft, useDraftStore, type WizardStep } from './draft-store';
import { buildVisit, validateStep, type FieldErrors } from './visit-validation';
import { useKeyboardVisible } from '../../hooks/use-keyboard-visible';
import { StepIndicator } from './StepIndicator';
import { LocationStep } from './steps/LocationStep';
import { PhotosStep } from './steps/PhotosStep';
import { OutcomeStep } from './steps/OutcomeStep';
import { DetailsStep } from './steps/DetailsStep';
import { ReviewStep } from './steps/ReviewStep';

const LAST_STEP: WizardStep = 4;
const AUTO_ADVANCE_MS = 450;

export function VisitFlowScreen({
  navigation,
  route,
}: RootScreenProps<'VisitFlow'>) {
  const { accountId } = route.params;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const agent = useAgent();
  const view = useAccountView(accountId);
  const draft = useDraft(accountId);
  const { start, patch, patchFields, discard } = useDraftStore.getState();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [hasAttempted, setAttempted] = useState(false);
  const [isExitOpen, setExitOpen] = useState(false);
  const [isSubmitting, setSubmitting] = useState(false);
  const [isScrollEnabled, setScrollEnabled] = useState(true);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  // The home-indicator inset is hidden behind the keyboard, so drop it while typing.
  const isKeyboardVisible = useKeyboardVisible();

  useEffect(() => {
    if (!useDraftStore.getState().drafts[accountId]) {
      start(accountId, uuidV4());
    }
  }, [accountId, start]);

  const step = draft?.step ?? 0;
  const account = view?.account ?? null;

  // Once the agent has tried to continue, re-validate live so errors clear as they fix them.
  useEffect(() => {
    if (hasAttempted && draft && account) {
      setErrors(validateStep(draft.step, draft, account));
    }
  }, [draft, account, hasAttempted]);

  const goTo = useCallback(
    (next: WizardStep) => {
      patch(accountId, { step: next });
      setAttempted(false);
      setErrors({});
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    },
    [accountId, patch],
  );

  const submit = useCallback(async () => {
    if (!draft || !account || !agent) {
      return;
    }
    setSubmitting(true);
    try {
      const visit = buildVisit(draft, account, agent);
      useOutboxStore.getState().enqueue(visit);
      discard(accountId, { keepPhotos: true });
      haptics.success();
      navigation.replace('VisitSuccess', { accountId, visitId: visit.id });
      syncNow().catch(err => logger.warn('Post-submit sync failed', { err }));
    } catch (err) {
      haptics.error();
      toast.error(
        'Can’t submit yet',
        err instanceof Error ? err.message : undefined,
      );
      setSubmitting(false);
    }
  }, [draft, account, agent, accountId, discard, navigation]);

  const goNext = useCallback(() => {
    if (!draft || !account) {
      return;
    }
    const stepErrors = validateStep(draft.step, draft, account);
    if (Object.keys(stepErrors).length > 0) {
      setAttempted(true);
      setErrors(stepErrors);
      haptics.error();
      toast.error('Check this step', Object.values(stepErrors)[0]);
      return;
    }
    if (draft.step === LAST_STEP) {
      submit();
      return;
    }
    haptics.light();
    goTo((draft.step + 1) as WizardStep);
  }, [draft, account, submit, goTo]);

  const goBack = useCallback(() => {
    if (step > 0) {
      haptics.selection();
      goTo((step - 1) as WizardStep);
    } else {
      setExitOpen(true);
    }
  }, [step, goTo]);

  useFocusEffect(
    useCallback(() => {
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack();
        return true;
      });
      return () => sub.remove();
    }, [goBack]),
  );

  if (!view || !account || !agent) {
    return (
      <View
        style={[
          styles.root,
          { backgroundColor: colors.background, paddingTop: insets.top },
        ]}
      >
        <EmptyState
          icon={X}
          title="Account unavailable"
          message="This account could not be loaded."
          actionLabel="Close"
          onAction={() => navigation.goBack()}
        />
      </View>
    );
  }
  if (!draft) {
    return (
      <View style={[styles.root, { backgroundColor: colors.background }]} />
    );
  }

  const selectOutcome = (code: OutcomeCode) => {
    if (code !== draft.outcome) {
      // Outcome-specific inputs don't carry over between outcomes.
      patch(accountId, { outcome: code, fields: {}, signature: null });
    }
  };

  const renderStep = () => {
    switch (step) {
      case 0:
        return null;
      case 1:
        return (
          <PhotosStep
            photos={draft.photos}
            location={draft.location}
            error={errors.photos}
            onChange={photos => patch(accountId, { photos })}
          />
        );
      case 2:
        return (
          <OutcomeStep
            value={draft.outcome}
            error={errors.outcome}
            onChange={selectOutcome}
          />
        );
      case 3:
        return (
          <DetailsStep
            draft={draft}
            account={account}
            errors={errors}
            setFields={fields => patchFields(accountId, fields)}
            setContact={contact =>
              patch(accountId, { contact: { ...draft.contact, ...contact } })
            }
            setReason={reason => patch(accountId, { reason })}
            setRemarks={remarks => patch(accountId, { remarks })}
          />
        );
      case 4:
        return (
          <ReviewStep
            draft={draft}
            account={account}
            agent={agent}
            error={errors.signature}
            onSignature={signature => patch(accountId, { signature })}
            onDrawingChange={drawing => setScrollEnabled(!drawing)}
          />
        );
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + SPACING.sm,
            backgroundColor: colors.chrome,
            borderBottomColor: colors.separator,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <PressableScale
            testID="visit-close"
            accessibilityLabel="Close visit"
            haptic="selection"
            onPress={() => setExitOpen(true)}
            style={[styles.close, { backgroundColor: colors.fill }]}
          >
            <X size={18} color={colors.label} strokeWidth={2.6} />
          </PressableScale>
          <View style={styles.headerText}>
            <AppText variant="headline" numberOfLines={1}>
              {account.customerName}
            </AppText>
            <AppText variant="caption" color="secondaryLabel">
              #{account.accountNumber}
            </AppText>
          </View>
          <View style={styles.close} />
        </View>
        <StepIndicator step={step} />
      </View>

      {/* Edge-to-edge Android doesn't resize the window for the IME, so avoid it explicitly. */}
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        {step === 0 ? (
          <Animated.View entering={FadeIn.duration(250)} style={styles.flex}>
            <LocationStep
              account={account}
              value={draft.location}
              error={errors.location}
              onChange={location => {
                patch(accountId, { location });
                haptics.success();
                setTimeout(() => goTo(1), AUTO_ADVANCE_MS);
              }}
            />
          </Animated.View>
        ) : (
          <View style={styles.flex}>
            <ScrollView
              ref={scrollRef}
              scrollEnabled={isScrollEnabled}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.content}
              showsVerticalScrollIndicator={false}
            >
              <Animated.View
                key={step}
                entering={SlideInRight.springify().damping(22).mass(0.8)}
              >
                {renderStep()}
              </Animated.View>
            </ScrollView>
          </View>
        )}

        {/* On the map step the panel's own "Confirm pin" button drives progress. */}
        {step === 0 && !draft.location ? (
          <View style={{ height: insets.bottom }} />
        ) : (
          <View
            style={[
              styles.footer,
              {
                paddingBottom:
                  (isKeyboardVisible ? 0 : insets.bottom) + SPACING.md,
                backgroundColor: colors.chrome,
                borderTopColor: colors.separator,
              },
            ]}
          >
            {step > 0 ? (
              <Button
                testID="wizard-back"
                title="Back"
                variant="secondary"
                icon={ArrowLeft}
                fullWidth={false}
                onPress={goBack}
                style={styles.backButton}
              />
            ) : null}
            <Button
              testID="wizard-next"
              title={step === LAST_STEP ? 'Submit visit' : 'Continue'}
              icon={step === LAST_STEP ? Check : ArrowRight}
              iconPosition={step === LAST_STEP ? 'left' : 'right'}
              variant={step === LAST_STEP ? 'success' : 'primary'}
              loading={isSubmitting}
              onPress={goNext}
              style={styles.flex}
            />
          </View>
        )}
      </KeyboardAvoidingView>

      <ConfirmSheet
        visible={isExitOpen}
        title="Leave this visit?"
        message="Save it as a draft to finish later, or discard everything captured so far."
        confirmLabel="Save draft & exit"
        secondaryLabel="Discard visit"
        cancelLabel="Keep working"
        onConfirm={() => {
          setExitOpen(false);
          toast.info(
            'Draft saved',
            'Resume it from Today or the account page.',
          );
          navigation.goBack();
        }}
        onSecondary={() => {
          setExitOpen(false);
          discard(accountId);
          navigation.goBack();
        }}
        onCancel={() => setExitOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  header: {
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
    gap: SPACING.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  headerText: { flex: 1, alignItems: 'center' },
  close: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: { padding: SPACING.lg, paddingBottom: SPACING.huge },
  footer: {
    flexDirection: 'row',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  backButton: { paddingHorizontal: SPACING.lg },
});
