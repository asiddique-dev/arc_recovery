import React, { useEffect } from 'react';
import { BackHandler, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Path } from 'react-native-svg';
import {
  ArrowRight,
  CloudUpload,
  Navigation,
  WifiOff,
} from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { Button } from '../../components/Button';
import { Card } from '../../components/Card';
import { Tag } from '../../components/Chip';
import { useIsOnline } from '../../components/Misc';
import { useTheme } from '../../theme/ThemeProvider';
import { SPACING } from '../../theme/tokens';
import { formatDistance, formatPKR } from '../../utils/format';
import type { RootScreenProps } from '../../app/navigation/types';
import { useAccountViews } from '../accounts/use-accounts';
import { useOutboxStore } from '../sync/outbox-store';
import { outcomeVisual, syncVisual } from './outcome-meta';

const AnimatedPath = Animated.createAnimatedComponent(Path);
const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const CHECK_LENGTH = 60;
const RING_LENGTH = 2 * Math.PI * 52;

function AnimatedCheck() {
  const { colors } = useTheme();
  const ring = useSharedValue(0);
  const check = useSharedValue(0);
  const pop = useSharedValue(0.6);

  useEffect(() => {
    ring.value = withTiming(1, {
      duration: 550,
      easing: Easing.out(Easing.cubic),
    });
    check.value = withDelay(
      380,
      withTiming(1, { duration: 380, easing: Easing.out(Easing.cubic) }),
    );
    pop.value = withSpring(1, { damping: 9, stiffness: 140 });
  }, [ring, check, pop]);

  const ringProps = useAnimatedProps(() => ({
    strokeDashoffset: RING_LENGTH * (1 - ring.value),
  }));
  const checkProps = useAnimatedProps(() => ({
    strokeDashoffset: CHECK_LENGTH * (1 - check.value),
  }));
  const popStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pop.value }],
  }));

  return (
    <Animated.View style={popStyle}>
      <Svg width={128} height={128} viewBox="0 0 120 120">
        <Circle cx="60" cy="60" r="52" fill={colors.green} fillOpacity={0.12} />
        <AnimatedCircle
          cx="60"
          cy="60"
          r="52"
          stroke={colors.green}
          strokeWidth={6}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${RING_LENGTH} ${RING_LENGTH}`}
          animatedProps={ringProps}
          transform="rotate(-90 60 60)"
        />
        <AnimatedPath
          d="M38 62 L53 77 L83 45"
          stroke={colors.green}
          strokeWidth={8}
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          strokeDasharray={`${CHECK_LENGTH} ${CHECK_LENGTH}`}
          animatedProps={checkProps}
        />
      </Svg>
    </Animated.View>
  );
}

export function VisitSuccessScreen({
  navigation,
  route,
}: RootScreenProps<'VisitSuccess'>) {
  const { accountId, visitId } = route.params;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isOnline = useIsOnline();
  const entry = useOutboxStore(s => s.entries[visitId]);
  const { views } = useAccountViews();

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      navigation.popToTop();
      return true;
    });
    return () => sub.remove();
  }, [navigation]);

  const next =
    views
      .filter(v => v.status === 'pending' && v.account.id !== accountId)
      .sort(
        (a, b) =>
          (a.distance ?? Number.POSITIVE_INFINITY) -
          (b.distance ?? Number.POSITIVE_INFINITY),
      )[0] ?? null;

  const outcome = entry
    ? outcomeVisual(entry.visit.details.outcome, colors)
    : null;
  const sync = entry ? syncVisual(entry.status, colors) : null;

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: colors.background,
          paddingTop: insets.top + SPACING.huge,
          paddingBottom: insets.bottom + SPACING.lg,
        },
      ]}
    >
      <View style={styles.center}>
        <AnimatedCheck />
        <Animated.View
          entering={FadeInDown.delay(450).duration(450)}
          style={styles.texts}
        >
          <AppText variant="title1" align="center">
            Visit recorded
          </AppText>
          <AppText variant="callout" color="secondaryLabel" align="center">
            {entry?.visit.customerName} · #{entry?.visit.accountNumber}
          </AppText>
          <View style={styles.tags}>
            {outcome ? (
              <Tag
                label={outcome.label}
                color={outcome.color}
                icon={outcome.icon}
                size="md"
              />
            ) : null}
            {sync ? (
              <Tag
                label={
                  !isOnline && entry?.status !== 'synced'
                    ? 'Saved offline'
                    : sync.label
                }
                color={
                  !isOnline && entry?.status !== 'synced'
                    ? colors.orange
                    : sync.color
                }
                icon={!isOnline ? WifiOff : CloudUpload}
                size="md"
              />
            ) : null}
          </View>
          {!isOnline ? (
            <AppText variant="footnote" color="secondaryLabel" align="center">
              It’s safely stored on this phone and will upload automatically
              when you’re back online.
            </AppText>
          ) : null}
        </Animated.View>
      </View>

      <Animated.View
        entering={FadeInDown.delay(650).duration(450)}
        style={styles.actions}
      >
        {next ? (
          <Card
            style={styles.next}
            onPress={() =>
              navigation.replace('AccountDetail', {
                accountId: next.account.id,
              })
            }
          >
            <View
              style={[styles.nextIcon, { backgroundColor: colors.tintSoft }]}
            >
              <Navigation size={20} color={colors.tint} strokeWidth={2.4} />
            </View>
            <View style={styles.flex}>
              <AppText variant="footnote" weight="semibold" color="tint">
                NEXT NEAREST
                {next.distance != null
                  ? ` · ${formatDistance(next.distance)}`
                  : ''}
              </AppText>
              <AppText variant="headline" numberOfLines={1}>
                {next.account.customerName}
              </AppText>
              <AppText
                variant="footnote"
                color="secondaryLabel"
                numberOfLines={1}
              >
                {formatPKR(next.account.outstanding.total)} due ·{' '}
                {next.account.area}
              </AppText>
            </View>
            <ArrowRight size={20} color={colors.tertiaryLabel} />
          </Card>
        ) : null}
        <Button
          testID="success-done"
          title="Done"
          onPress={() => navigation.popToTop()}
        />
        <Button
          title="View visit details"
          variant="plain"
          onPress={() => navigation.replace('VisitDetail', { visitId })}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    justifyContent: 'space-between',
  },
  center: { alignItems: 'center', gap: SPACING.xl },
  texts: { alignItems: 'center', gap: SPACING.sm },
  tags: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.sm,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  actions: { gap: SPACING.md },
  next: { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  nextIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  flex: { flex: 1, gap: 2 },
});
