import React, { useEffect } from 'react';
import {
  StyleSheet,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import type { LucideIcon } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING } from '../theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  color?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
  color,
}: EmptyStateProps) {
  const { colors } = useTheme();
  const tint = color ?? colors.tint;
  return (
    <View style={styles.empty}>
      <View style={[styles.emptyIcon, { backgroundColor: colors.tintSoft }]}>
        <Icon size={30} color={tint} strokeWidth={2} />
      </View>
      <AppText variant="title3" align="center">
        {title}
      </AppText>
      <AppText
        variant="callout"
        color="secondaryLabel"
        align="center"
        style={styles.emptyMessage}
      >
        {message}
      </AppText>
      {actionLabel && onAction ? (
        <Button
          title={actionLabel}
          onPress={onAction}
          variant="tinted"
          size="md"
          fullWidth={false}
          style={styles.emptyAction}
        />
      ) : null}
    </View>
  );
}

export function Skeleton({
  width = '100%',
  height = 14,
  radius = RADII.xs,
  style,
}: {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const pulse = useSharedValue(0.5);
  useEffect(() => {
    pulse.value = withRepeat(withTiming(1, { duration: 750 }), -1, true);
  }, [pulse]);
  const animatedStyle = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: radius,
          backgroundColor: colors.fillStrong,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}

export function SkeletonCard() {
  const { colors } = useTheme();
  return (
    <View style={[styles.skeletonCard, { backgroundColor: colors.surface }]}>
      <View style={styles.skeletonRow}>
        <Skeleton width={44} height={44} radius={22} />
        <View style={styles.skeletonText}>
          <Skeleton width="60%" height={15} />
          <Skeleton width="40%" height={12} />
        </View>
      </View>
      <Skeleton width="85%" height={12} />
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    paddingHorizontal: SPACING.xxxl,
    paddingVertical: SPACING.huge,
    gap: SPACING.sm,
  },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 34,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.sm,
  },
  emptyMessage: { maxWidth: 300 },
  emptyAction: { marginTop: SPACING.md },
  skeletonCard: {
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  skeletonRow: { flexDirection: 'row', gap: SPACING.md, alignItems: 'center' },
  skeletonText: { flex: 1, gap: SPACING.sm },
});
