import React, { useEffect, useRef, useState } from 'react';
import {
  BackHandler,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { RADII, SPACING } from '../theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';

const OPEN_SPRING = { damping: 26, stiffness: 260, mass: 0.9 };
const DISMISS_DRAG_PX = 110;
const OFFSCREEN = 900;

export interface SheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

/** iOS-style bottom sheet: grabber, rounded top, swipe-down or tap-outside to dismiss. */
export function Sheet({ visible, onClose, title, children }: SheetProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [mounted, setMounted] = useState(visible);
  const translateY = useSharedValue(OFFSCREEN);
  const backdrop = useSharedValue(0);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (visible) {
      setMounted(true);
      translateY.value = withSpring(0, OPEN_SPRING);
      backdrop.value = withTiming(1, { duration: 220 });
    } else if (mounted) {
      backdrop.value = withTiming(0, { duration: 200 });
      translateY.value = withTiming(
        OFFSCREEN,
        { duration: 240, easing: Easing.in(Easing.cubic) },
        finished => {
          if (finished) {
            runOnJS(setMounted)(false);
          }
        },
      );
    }
  }, [visible, mounted, translateY, backdrop]);

  useEffect(() => {
    if (!visible) {
      return;
    }
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onCloseRef.current();
      return true;
    });
    return () => sub.remove();
  }, [visible]);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
      onPanResponderMove: (_, g) => {
        translateY.value = Math.max(0, g.dy);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > DISMISS_DRAG_PX || g.vy > 1.2) {
          onCloseRef.current();
        } else {
          translateY.value = withSpring(0, OPEN_SPRING);
        }
      },
    }),
  ).current;

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));
  const backdropStyle = useAnimatedStyle(() => ({ opacity: backdrop.value }));

  if (!mounted) {
    return null;
  }

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.overlay },
          backdropStyle,
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={onClose}
          accessibilityLabel="Close"
        />
      </Animated.View>
      <Animated.View
        style={[
          styles.sheet,
          {
            backgroundColor: colors.surface,
            paddingBottom: insets.bottom + SPACING.lg,
          },
          sheetStyle,
        ]}
      >
        <View {...pan.panHandlers} style={styles.grabberArea}>
          <View
            style={[styles.grabber, { backgroundColor: colors.fillStrong }]}
          />
          {title ? (
            <AppText variant="title3" align="center" style={styles.title}>
              {title}
            </AppText>
          ) : null}
        </View>
        {children}
      </Animated.View>
    </Modal>
  );
}

export interface ConfirmSheetProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  secondaryLabel?: string;
  onSecondary?: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  loading?: boolean;
}

export function ConfirmSheet({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive,
  secondaryLabel,
  onSecondary,
  onConfirm,
  onCancel,
  loading,
}: ConfirmSheetProps) {
  return (
    <Sheet visible={visible} onClose={onCancel} title={title}>
      <View style={styles.confirmBody}>
        <AppText variant="callout" color="secondaryLabel" align="center">
          {message}
        </AppText>
        <View style={styles.confirmActions}>
          <Button
            title={confirmLabel}
            variant={destructive ? 'destructive' : 'primary'}
            onPress={onConfirm}
            loading={loading}
          />
          {secondaryLabel && onSecondary ? (
            <Button
              title={secondaryLabel}
              variant="tinted"
              onPress={onSecondary}
            />
          ) : null}
          <Button title={cancelLabel} variant="secondary" onPress={onCancel} />
        </View>
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: RADII.xxl,
    borderTopRightRadius: RADII.xxl,
    paddingHorizontal: SPACING.xl,
    maxHeight: '92%',
  },
  grabberArea: {
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
    alignItems: 'center',
  },
  grabber: { width: 38, height: 5, borderRadius: 3 },
  title: { marginTop: SPACING.md },
  confirmBody: { gap: SPACING.xl },
  confirmActions: { gap: SPACING.sm },
});
