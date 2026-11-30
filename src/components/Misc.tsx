import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  LinearGradient,
  Path,
  Rect,
  Stop,
} from 'react-native-svg';
import { useNetInfo } from '@react-native-community/netinfo';
import { CloudUpload, Wifi, WifiOff } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { withAlpha } from '../theme/colors';
import { RADII, SPACING } from '../theme/tokens';
import { initials } from '../utils/format';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

/** The ARC mark: an open arc ring with a location dot. */
export function ArcLogo({
  size = 64,
  withTile = true,
}: {
  size?: number;
  withTile?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <LinearGradient id="arcTile" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#2E8BFF" />
          <Stop offset="0.55" stopColor="#0A5CF0" />
          <Stop offset="1" stopColor="#3A2FD6" />
        </LinearGradient>
      </Defs>
      {withTile ? (
        <Rect width="120" height="120" rx="27" fill="url(#arcTile)" />
      ) : null}
      <Path
        d="M44.3 80.9 A26.5 26.5 0 1 1 75.7 80.9"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth={10}
        strokeLinecap="round"
      />
      <Circle cx="60" cy="59" r="9" fill="#FFFFFF" />
      <Circle cx="60" cy="93" r="4.3" fill="#FFFFFF" fillOpacity={0.85} />
    </Svg>
  );
}

export function Avatar({
  name,
  size = 40,
  onPress,
}: {
  name: string;
  size?: number;
  onPress?: () => void;
}) {
  const content = (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="avatar" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor="#5AA2FF" />
            <Stop offset="1" stopColor="#3A2FD6" />
          </LinearGradient>
        </Defs>
        <Circle cx={size / 2} cy={size / 2} r={size / 2} fill="url(#avatar)" />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <AppText
          variant={size > 50 ? 'title2' : 'subhead'}
          weight="semibold"
          tint="#FFFFFF"
        >
          {initials(name)}
        </AppText>
      </View>
    </View>
  );
  if (!onPress) {
    return content;
  }
  return (
    <PressableScale
      testID="avatar-button"
      accessibilityLabel="Profile"
      haptic="selection"
      onPress={onPress}
    >
      {content}
    </PressableScale>
  );
}

/** True when the device has (or may have) a connection; null-safe for first render. */
export function useIsOnline(): boolean {
  const net = useNetInfo();
  return net.isConnected !== false;
}

export function ConnectionPill({
  pending,
  onPress,
}: {
  pending: number;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const isOnline = useIsOnline();
  const color = !isOnline
    ? colors.orange
    : pending > 0
    ? colors.tint
    : colors.green;
  const Icon = !isOnline ? WifiOff : pending > 0 ? CloudUpload : Wifi;
  const label = !isOnline
    ? 'Offline'
    : pending > 0
    ? `${pending} to upload`
    : 'All synced';
  return (
    <PressableScale
      testID="connection-pill"
      haptic="selection"
      onPress={onPress}
      style={[styles.pill, { backgroundColor: withAlpha(color, 0.13) }]}
    >
      <Icon size={14} color={color} strokeWidth={2.4} />
      <AppText variant="caption" weight="semibold" tint={color}>
        {label}
      </AppText>
    </PressableScale>
  );
}

export function OfflineBanner() {
  const { colors } = useTheme();
  const isOnline = useIsOnline();
  if (isOnline) {
    return null;
  }
  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: withAlpha(colors.orange, 0.14) },
      ]}
    >
      <WifiOff size={16} color={colors.orange} strokeWidth={2.4} />
      <AppText variant="footnote" weight="medium" style={styles.bannerText}>
        You’re offline. Visits are saved on this phone and upload automatically
        when you reconnect.
      </AppText>
    </View>
  );
}

export function Divider({ inset = 0 }: { inset?: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.separator,
        marginLeft: inset,
      }}
    />
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    alignSelf: 'flex-start',
  },
  banner: {
    flexDirection: 'row',
    gap: SPACING.sm,
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADII.md,
  },
  bannerText: { flex: 1 },
});
