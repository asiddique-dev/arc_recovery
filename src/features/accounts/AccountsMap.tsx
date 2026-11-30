import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { LocateFixed, X } from 'lucide-react-native';
import { AppText } from '../../components/AppText';
import { PressableScale } from '../../components/PressableScale';
import { useTheme } from '../../theme/ThemeProvider';
import { RADII, SPACING } from '../../theme/tokens';
import {
  LeafletMap,
  type LeafletMapHandle,
  type MapMarker,
} from '../map/LeafletMap';
import { AccountCard, statusVisual } from './AccountCard';
import { useLastFix } from './location-store';
import type { AccountView } from './use-accounts';

const OKARA_CENTER = { latitude: 30.8091, longitude: 73.4475 };

interface AccountsMapProps {
  views: AccountView[];
  onOpen: (accountId: string) => void;
}

/** All assigned accounts as colour-coded pins (orange pending, blue follow-up, green visited). */
export function AccountsMap({ views, onOpen }: AccountsMapProps) {
  const { colors, shadows } = useTheme();
  const fix = useLastFix();
  const mapRef = React.useRef<LeafletMapHandle>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isOffline, setOffline] = useState(false);

  const located = views.filter(v => v.account.location);
  const markers = useMemo<MapMarker[]>(
    () =>
      located.map(v => ({
        id: v.account.id,
        latitude: v.account.location!.latitude,
        longitude: v.account.location!.longitude,
        color: statusVisual(v.status, colors).color,
        selected: v.account.id === selectedId,
      })),
    [located, colors, selectedId],
  );
  const selected = views.find(v => v.account.id === selectedId) ?? null;

  return (
    <View style={styles.root}>
      <LeafletMap
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialCenter={fix ?? OKARA_CENTER}
        initialZoom={14}
        markers={markers}
        fitToMarkers
        user={fix ? { ...fix, accuracy: fix.accuracy } : null}
        onMarkerPress={setSelectedId}
        onTilesUnavailable={() => setOffline(true)}
      />
      <View style={styles.legend} pointerEvents="none">
        {(['pending', 'follow_up', 'visited'] as const).map(s => {
          const meta = statusVisual(s, colors);
          return (
            <View
              key={s}
              style={[
                styles.legendItem,
                { backgroundColor: colors.surface },
                shadows.card,
              ]}
            >
              <View
                style={[styles.legendDot, { backgroundColor: meta.color }]}
              />
              <AppText variant="caption" weight="semibold">
                {meta.label}
              </AppText>
            </View>
          );
        })}
      </View>
      {fix ? (
        <PressableScale
          accessibilityLabel="Center on my location"
          haptic="light"
          onPress={() => mapRef.current?.flyTo(fix, 16)}
          style={[
            styles.locate,
            { backgroundColor: colors.surface },
            shadows.raised,
          ]}
        >
          <LocateFixed size={22} color={colors.tint} strokeWidth={2.2} />
        </PressableScale>
      ) : null}
      {isOffline ? (
        <View style={[styles.offline, { backgroundColor: colors.surface }]}>
          <AppText variant="footnote" color="secondaryLabel">
            Map tiles need internet. Pins still work.
          </AppText>
        </View>
      ) : null}
      {selected ? (
        <Animated.View
          entering={FadeInDown.springify().damping(18)}
          exiting={FadeOutDown.duration(150)}
          style={styles.preview}
        >
          <AccountCard
            view={selected}
            onPress={() => onOpen(selected.account.id)}
          />
          <PressableScale
            accessibilityLabel="Close preview"
            haptic="selection"
            onPress={() => setSelectedId(null)}
            style={[
              styles.close,
              { backgroundColor: colors.surface },
              shadows.raised,
            ]}
          >
            <X size={14} color={colors.label} strokeWidth={2.6} />
          </PressableScale>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, borderRadius: RADII.lg, overflow: 'hidden' },
  legend: {
    position: 'absolute',
    top: SPACING.md,
    left: SPACING.md,
    flexDirection: 'row',
    gap: 6,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  legendDot: { width: 9, height: 9, borderRadius: 5 },
  locate: {
    position: 'absolute',
    right: SPACING.md,
    top: SPACING.md,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offline: {
    position: 'absolute',
    top: 60,
    alignSelf: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  preview: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    bottom: SPACING.md,
  },
  close: {
    position: 'absolute',
    top: -12,
    right: -6,
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
