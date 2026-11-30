import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  FadeOutUp,
  LinearTransition,
  SlideInUp,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { create } from 'zustand';
import {
  CircleCheck,
  CircleExclamationPoint,
  Info,
  WifiOff,
  type LucideIcon,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING } from '../theme/tokens';
import { AppText } from './AppText';

type ToastKind = 'success' | 'error' | 'info' | 'offline';

interface ToastItem {
  id: number;
  kind: ToastKind;
  title: string;
  message?: string;
}

interface ToastState {
  items: ToastItem[];
  show: (toast: Omit<ToastItem, 'id'>) => void;
  dismiss: (id: number) => void;
}

const DISPLAY_MS = 3200;
let nextId = 1;

export const useToastStore = create<ToastState>(set => ({
  items: [],
  show: toast =>
    set(state => ({
      items: [...state.items.slice(-1), { ...toast, id: nextId++ }],
    })),
  dismiss: id =>
    set(state => ({ items: state.items.filter(t => t.id !== id) })),
}));

export const toast = {
  success: (title: string, message?: string) =>
    useToastStore.getState().show({ kind: 'success', title, message }),
  error: (title: string, message?: string) =>
    useToastStore.getState().show({ kind: 'error', title, message }),
  info: (title: string, message?: string) =>
    useToastStore.getState().show({ kind: 'info', title, message }),
  offline: (title: string, message?: string) =>
    useToastStore.getState().show({ kind: 'offline', title, message }),
};

function ToastCard({ item }: { item: ToastItem }) {
  const { colors, shadows } = useTheme();
  const dismiss = useToastStore(s => s.dismiss);
  const meta: Record<ToastKind, { icon: LucideIcon; color: string }> = {
    success: { icon: CircleCheck, color: colors.green },
    error: { icon: CircleExclamationPoint, color: colors.red },
    info: { icon: Info, color: colors.tint },
    offline: { icon: WifiOff, color: colors.orange },
  };
  const { icon: Icon, color } = meta[item.kind];

  useEffect(() => {
    const timer = setTimeout(() => dismiss(item.id), DISPLAY_MS);
    return () => clearTimeout(timer);
  }, [item.id, dismiss]);

  return (
    <Animated.View
      entering={SlideInUp.springify().damping(18)}
      exiting={FadeOutUp.duration(200)}
      layout={LinearTransition}
      style={[
        styles.card,
        { backgroundColor: colors.surfaceElevated },
        shadows.floating,
      ]}
      accessibilityLiveRegion="polite"
    >
      <Icon size={22} color={color} strokeWidth={2.2} />
      <View style={styles.text}>
        <AppText variant="subhead" weight="semibold">
          {item.title}
        </AppText>
        {item.message ? (
          <AppText variant="footnote" color="secondaryLabel">
            {item.message}
          </AppText>
        ) : null}
      </View>
    </Animated.View>
  );
}

/** Mount once at the app root, above navigation. */
export function ToastHost() {
  const insets = useSafeAreaInsets();
  const items = useToastStore(s => s.items);
  return (
    <View
      pointerEvents="none"
      style={[styles.host, { top: insets.top + SPACING.sm }]}
    >
      {items.map(item => (
        <ToastCard key={item.id} item={item} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    left: SPACING.lg,
    right: SPACING.lg,
    gap: SPACING.sm,
    zIndex: 1000,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    borderRadius: RADII.xl,
  },
  text: { flex: 1, gap: 1 },
});
