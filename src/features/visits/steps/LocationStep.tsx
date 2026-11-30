import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import {
  Crosshair,
  LocateFixed,
  MapPin,
  Satellite,
  ShieldExclamationPoint,
  TriangleExclamationPoint,
} from 'lucide-react-native';
import { AppText } from '../../../components/AppText';
import { Button } from '../../../components/Button';
import { PressableScale } from '../../../components/PressableScale';
import { useTheme } from '../../../theme/ThemeProvider';
import { withAlpha } from '../../../theme/colors';
import { RADII, SPACING } from '../../../theme/tokens';
import { FIELD_RULES } from '../../../config/env';
import {
  LocationError,
  watchFix,
  type GpsFix,
} from '../../../services/location';
import {
  openAppSettings,
  openLocationSettings,
} from '../../../services/permissions';
import { distanceMeters, type LatLng } from '../../../utils/geo';
import { formatCoordinate, formatDistance } from '../../../utils/format';
import type { Account, VisitLocation } from '../../../domain/types';
import { LeafletMap, type LeafletMapHandle } from '../../map/LeafletMap';
import { useLocationStore } from '../../accounts/location-store';

const OKARA_CENTER = { latitude: 30.8091, longitude: 73.4475 };

interface LocationStepProps {
  account: Account;
  value: VisitLocation | null;
  error?: string;
  onChange: (location: VisitLocation) => void;
}

function accuracyLabel(accuracy: number): { text: string; good: boolean } {
  if (accuracy <= FIELD_RULES.GOOD_ACCURACY_METERS) {
    return { text: `±${Math.round(accuracy)} m · Strong GPS`, good: true };
  }
  if (accuracy <= 60) {
    return { text: `±${Math.round(accuracy)} m · Fair GPS`, good: false };
  }
  return {
    text: `±${Math.round(accuracy)} m · Weak GPS — move outdoors`,
    good: false,
  };
}

/** Apple-Maps-style picker: the pin stays centred while the map moves beneath it. */
export function LocationStep({
  account,
  value,
  error,
  onChange,
}: LocationStepProps) {
  const { colors, shadows } = useTheme();
  const mapRef = useRef<LeafletMapHandle>(null);
  const [fix, setFix] = useState<GpsFix | null>(null);
  const [gpsError, setGpsError] = useState<LocationError | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [center, setCenter] = useState<LatLng | null>(value);
  const hasCentered = useRef(value != null);
  const pinLift = useSharedValue(0);

  const initialCenter =
    value ??
    account.location ??
    useLocationStore.getState().lastFix ??
    OKARA_CENTER;

  useEffect(() => {
    let unsubscribe: (() => void) | null = null;
    let cancelled = false;
    watchFix(next => {
      setGpsError(null);
      setFix(next);
      useLocationStore.getState().setFix(next);
      if (!hasCentered.current) {
        hasCentered.current = true;
        mapRef.current?.flyTo(next, 18);
        setCenter({ latitude: next.latitude, longitude: next.longitude });
      }
    }, setGpsError)
      .then(stop => {
        if (cancelled) {
          stop();
        } else {
          unsubscribe = stop;
        }
      })
      .catch(err =>
        setGpsError(
          err instanceof LocationError
            ? err
            : new LocationError('unavailable', 'Location unavailable.'),
        ),
      );
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [attempt]);

  const retry = useCallback(() => {
    setGpsError(null);
    setAttempt(n => n + 1);
  }, []);

  // Coming back from Settings (location or permission turned on) restarts the watch.
  useEffect(() => {
    if (!gpsError) {
      return;
    }
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        retry();
      }
    });
    return () => sub.remove();
  }, [gpsError, retry]);

  const pinStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -pinLift.value }],
  }));
  const shadowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - pinLift.value / 40 }],
    opacity: 0.35 - pinLift.value / 60,
  }));

  const onMoveStart = useCallback(() => {
    pinLift.value = withSpring(14, { damping: 14, stiffness: 300 });
  }, [pinLift]);

  const onMoveEnd = useCallback(
    (next: LatLng) => {
      pinLift.value = withSpring(0, { damping: 12, stiffness: 320 });
      setCenter(next);
    },
    [pinLift],
  );

  const distanceFromRegistered =
    center && account.location
      ? distanceMeters(center, account.location)
      : null;
  const driftFromGps = center && fix ? distanceMeters(center, fix) : null;
  const isMismatch =
    distanceFromRegistered != null &&
    distanceFromRegistered > FIELD_RULES.LOCATION_MISMATCH_METERS;
  const isConfirmed =
    value != null &&
    center != null &&
    Math.abs(value.latitude - center.latitude) < 1e-6 &&
    Math.abs(value.longitude - center.longitude) < 1e-6;
  const accuracy = fix ? accuracyLabel(fix.accuracy) : null;

  const confirm = () => {
    if (!center || !fix) {
      return;
    }
    onChange({
      latitude: Number(center.latitude.toFixed(6)),
      longitude: Number(center.longitude.toFixed(6)),
      accuracy: Math.round(fix.accuracy),
      isMocked: fix.isMocked,
      capturedAt: new Date().toISOString(),
      distanceFromRegistered:
        distanceFromRegistered != null
          ? Math.round(distanceFromRegistered)
          : null,
    });
  };

  return (
    <View style={styles.root}>
      <LeafletMap
        ref={mapRef}
        style={StyleSheet.absoluteFill}
        initialCenter={initialCenter}
        initialZoom={17.5}
        user={
          fix
            ? {
                latitude: fix.latitude,
                longitude: fix.longitude,
                accuracy: fix.accuracy,
              }
            : null
        }
        registered={account.location}
        onMoveStart={onMoveStart}
        onMoveEnd={onMoveEnd}
      />

      <View pointerEvents="none" style={styles.pinWrap}>
        <Animated.View style={[styles.pinShadow, shadowStyle]} />
        <Animated.View style={[styles.pin, pinStyle]}>
          <View
            style={[
              styles.pinHead,
              { backgroundColor: isConfirmed ? colors.green : colors.red },
            ]}
          >
            <MapPin size={20} color="#FFFFFF" strokeWidth={2.6} />
          </View>
          <View
            style={[
              styles.pinStem,
              { backgroundColor: isConfirmed ? colors.green : colors.red },
            ]}
          />
        </Animated.View>
      </View>

      <PressableScale
        testID="recenter"
        accessibilityLabel="Recenter on my location"
        haptic="light"
        onPress={() => fix && mapRef.current?.flyTo(fix, 18)}
        style={[
          styles.recenter,
          { backgroundColor: colors.surface },
          shadows.raised,
        ]}
      >
        <LocateFixed size={22} color={colors.tint} strokeWidth={2.2} />
      </PressableScale>

      <View
        style={[
          styles.panel,
          { backgroundColor: colors.surface },
          shadows.floating,
        ]}
      >
        {gpsError ? (
          <LocationErrorPanel error={gpsError} onRetry={retry} />
        ) : (
          <View style={styles.panelGap}>
            <View style={styles.row}>
              <View
                style={[
                  styles.chip,
                  {
                    backgroundColor: withAlpha(
                      accuracy?.good ? colors.green : colors.orange,
                      0.14,
                    ),
                  },
                ]}
              >
                <Satellite
                  size={13}
                  color={accuracy?.good ? colors.green : colors.orange}
                  strokeWidth={2.4}
                />
                <AppText
                  variant="caption"
                  weight="semibold"
                  tint={accuracy?.good ? colors.green : colors.orange}
                >
                  {accuracy?.text ?? 'Finding your location…'}
                </AppText>
              </View>
            </View>
            <View style={styles.row}>
              <Crosshair size={16} color={colors.secondaryLabel} />
              <AppText variant="subhead" color="secondaryLabel" tabular>
                {center
                  ? `${formatCoordinate(center.latitude)}, ${formatCoordinate(
                      center.longitude,
                    )}`
                  : '—'}
              </AppText>
            </View>
            {distanceFromRegistered != null ? (
              <AppText
                variant="footnote"
                weight="medium"
                tint={isMismatch ? colors.red : colors.secondaryLabel}
              >
                {isMismatch
                  ? `⚠ ${formatDistance(
                      distanceFromRegistered,
                    )} from the registered address — confirm you’re at the right house.`
                  : `${formatDistance(
                      distanceFromRegistered,
                    )} from the registered address (orange pin).`}
              </AppText>
            ) : (
              <AppText variant="footnote" color="secondaryLabel">
                No registered location — this pin will become the account’s
                location.
              </AppText>
            )}
            {driftFromGps != null && driftFromGps > 40 ? (
              <AppText variant="footnote" color="secondaryLabel">
                Pin moved {formatDistance(driftFromGps)} from your GPS position.
              </AppText>
            ) : null}
            {fix?.isMocked ? (
              <View style={styles.row}>
                <ShieldExclamationPoint size={16} color={colors.red} />
                <AppText
                  variant="footnote"
                  weight="semibold"
                  tint={colors.red}
                  style={styles.flex}
                >
                  Mock location app detected. This visit will be flagged for
                  review.
                </AppText>
              </View>
            ) : null}
            {error && !isConfirmed ? (
              <AppText variant="footnote" color="red">
                {error}
              </AppText>
            ) : null}
            <Button
              testID="confirm-pin"
              title={isConfirmed ? 'Pin confirmed' : 'Confirm doorstep pin'}
              variant={isConfirmed ? 'success' : 'primary'}
              size="md"
              disabled={!fix || !center}
              onPress={confirm}
            />
          </View>
        )}
      </View>
    </View>
  );
}

interface LocationErrorPanelProps {
  error: LocationError;
  onRetry: () => void;
}

/** Every error state offers Retry, so the agent is never stuck without an action. */
function LocationErrorPanel({ error, onRetry }: LocationErrorPanelProps) {
  const { colors } = useTheme();
  const isBlocked = error.code === 'permission_blocked';
  return (
    <View style={styles.panelGap}>
      <View style={styles.row}>
        <TriangleExclamationPoint size={18} color={colors.orange} />
        <AppText variant="subhead" weight="semibold" style={styles.flex}>
          {error.message}
        </AppText>
      </View>
      <Button
        testID="location-retry"
        title="Retry"
        variant="primary"
        size="md"
        onPress={onRetry}
      />
      <Button
        title={isBlocked ? 'Open Settings' : 'Turn on location'}
        variant="tinted"
        size="md"
        onPress={isBlocked ? openAppSettings : openLocationSettings}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  pinWrap: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pin: { alignItems: 'center', marginBottom: 52 },
  pinHead: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 14px rgba(0,0,0,0.3)',
  },
  pinStem: {
    width: 3,
    height: 14,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  pinShadow: {
    position: 'absolute',
    width: 14,
    height: 6,
    borderRadius: 7,
    backgroundColor: '#000',
  },
  recenter: {
    position: 'absolute',
    right: SPACING.lg,
    top: SPACING.lg,
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: {
    position: 'absolute',
    left: SPACING.md,
    right: SPACING.md,
    bottom: SPACING.md,
    borderRadius: RADII.xl,
    padding: SPACING.lg,
  },
  panelGap: { gap: SPACING.sm + 2 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
});
