import React from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { ChevronLeft } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { SPACING } from '../theme/tokens';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

export const COMPACT_HEADER_HEIGHT = 48;

/** Tracks scroll offset so a compact title can fade in once the large title scrolls away. */
export function useCollapsingTitle() {
  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler(event => {
    scrollY.value = event.contentOffset.y;
  });
  return { scrollY, onScroll };
}

interface CompactHeaderProps {
  title: string;
  scrollY: SharedValue<number>;
  right?: React.ReactNode;
  /** Scroll offset at which the bar starts appearing (taller heroes need a later start). */
  offset?: number;
}

export function CompactHeader({
  title,
  scrollY,
  right,
  offset = 0,
}: CompactHeaderProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const backgroundStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [offset + 10, offset + 50],
      [0, 1],
      'clamp',
    ),
  }));
  const titleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(
      scrollY.value,
      [offset + 36, offset + 64],
      [0, 1],
      'clamp',
    ),
    transform: [
      {
        translateY: interpolate(
          scrollY.value,
          [offset + 36, offset + 64],
          [6, 0],
          'clamp',
        ),
      },
    ],
  }));

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.compact,
        { paddingTop: insets.top, height: insets.top + COMPACT_HEADER_HEIGHT },
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: colors.chrome,
            borderBottomColor: colors.separator,
            borderBottomWidth: StyleSheet.hairlineWidth,
          },
          backgroundStyle,
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[styles.compactTitle, titleStyle]}
      >
        <AppText variant="headline">{title}</AppText>
      </Animated.View>
      <Animated.View
        pointerEvents="box-none"
        style={[styles.compactRight, titleStyle]}
      >
        {right}
      </Animated.View>
    </View>
  );
}

interface LargeTitleProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  right?: React.ReactNode;
}

export function LargeTitle({
  title,
  eyebrow,
  subtitle,
  right,
}: LargeTitleProps) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={[
        styles.large,
        { paddingTop: insets.top + COMPACT_HEADER_HEIGHT - 6 },
      ]}
    >
      <View style={styles.largeText}>
        {eyebrow ? (
          <AppText
            variant="footnote"
            weight="semibold"
            color="secondaryLabel"
            uppercase
          >
            {eyebrow}
          </AppText>
        ) : null}
        <AppText
          variant="largeTitle"
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.75}
        >
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="subhead" color="secondaryLabel" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

interface NavBarProps {
  title?: string;
  right?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  /** Floating over content (maps/heroes): no background, circular back button. */
  transparent?: boolean;
}

export function NavBar({
  title,
  right,
  onBack,
  backLabel = 'Back',
  transparent,
}: NavBarProps) {
  const { colors, shadows } = useTheme();
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const handleBack = onBack ?? (() => navigation.goBack());

  return (
    <View
      style={[
        styles.nav,
        { paddingTop: insets.top, height: insets.top + 52 },
        transparent
          ? styles.navTransparent
          : {
              backgroundColor: colors.chrome,
              borderBottomColor: colors.separator,
              borderBottomWidth: StyleSheet.hairlineWidth,
            },
      ]}
      pointerEvents="box-none"
    >
      <PressableScale
        testID="nav-back"
        accessibilityRole="button"
        accessibilityLabel={backLabel}
        haptic="selection"
        onPress={handleBack}
        style={[
          styles.back,
          transparent && [
            styles.backFloating,
            { backgroundColor: colors.surface },
            shadows.raised,
          ],
        ]}
      >
        <ChevronLeft size={26} color={colors.tint} strokeWidth={2.4} />
        {!transparent ? (
          <AppText variant="body" tint={colors.tint}>
            {backLabel}
          </AppText>
        ) : null}
      </PressableScale>
      {title && !transparent ? (
        <View
          pointerEvents="none"
          style={[styles.navTitle, { top: insets.top }]}
        >
          <AppText variant="headline" numberOfLines={1}>
            {title}
          </AppText>
        </View>
      ) : null}
      <View style={styles.navRight}>{right}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  compact: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  compactTitle: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: COMPACT_HEADER_HEIGHT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  compactRight: {
    position: 'absolute',
    right: SPACING.lg,
    bottom: 0,
    height: COMPACT_HEADER_HEIGHT,
    justifyContent: 'center',
  },
  large: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingBottom: SPACING.md,
  },
  largeText: { flex: 1 },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    zIndex: 10,
  },
  navTransparent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: SPACING.lg,
  },
  back: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    paddingRight: SPACING.sm,
  },
  backFloating: {
    width: 42,
    height: 42,
    borderRadius: 21,
    justifyContent: 'center',
    paddingRight: 2,
  },
  navTitle: {
    position: 'absolute',
    left: 90,
    right: 90,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navRight: {
    marginLeft: 'auto',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
});
