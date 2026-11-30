import Geolocation, {
  type GeolocationError,
  type GeolocationResponse,
} from '@react-native-community/geolocation';
import { requestLocationPermission } from './permissions';
import { logger } from './logger';
import { FIELD_RULES } from '../config/env';

// 'playServices' = fused provider (GPS + Wi-Fi + cell), which gets a fix indoors.
// 'auto' meant raw GPS_PROVIDER only, which never reports under a roof. The native
// module falls back to the Android LocationManager when Play Services is missing.
Geolocation.setRNConfiguration({
  skipPermissionRequests: true,
  authorizationLevel: 'whenInUse',
  locationProvider: 'playServices',
});

export interface GpsFix {
  latitude: number;
  longitude: number;
  accuracy: number;
  isMocked: boolean;
  capturedAt: string;
}

export type LocationErrorCode =
  | 'permission_denied'
  | 'permission_blocked'
  | 'unavailable'
  | 'timeout';

export class LocationError extends Error {
  constructor(public readonly code: LocationErrorCode, message: string) {
    super(message);
    this.name = 'LocationError';
  }
}

const HIGH_ACCURACY_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 20_000,
  maximumAge: 10_000,
};

function toFix(position: GeolocationResponse): GpsFix {
  // Android reports mock providers on the position object; surface it for anti-fraud.
  const mocked = (position as GeolocationResponse & { mocked?: boolean })
    .mocked;
  return {
    latitude: position.coords.latitude,
    longitude: position.coords.longitude,
    accuracy: position.coords.accuracy ?? 999,
    isMocked: mocked === true,
    capturedAt: new Date(position.timestamp || Date.now()).toISOString(),
  };
}

function mapError(error: GeolocationError): LocationError {
  if (error.code === error.PERMISSION_DENIED) {
    return new LocationError(
      'permission_denied',
      'Location permission was denied.',
    );
  }
  if (error.code === error.TIMEOUT) {
    return new LocationError(
      'timeout',
      'Getting your location took too long. Try again in the open.',
    );
  }
  return new LocationError(
    'unavailable',
    'Location is unavailable. Turn on location services.',
  );
}

async function ensurePermission(): Promise<void> {
  const result = await requestLocationPermission();
  if (result === 'blocked') {
    throw new LocationError(
      'permission_blocked',
      'Location access is blocked. Enable it in Settings.',
    );
  }
  if (result !== 'granted') {
    throw new LocationError(
      'permission_denied',
      'Location permission is required to pin a visit.',
    );
  }
}

export async function getCurrentFix(): Promise<GpsFix> {
  await ensurePermission();
  return new Promise<GpsFix>((resolve, reject) => {
    Geolocation.getCurrentPosition(
      position => resolve(toFix(position)),
      error => {
        logger.warn('getCurrentPosition failed', {
          code: error.code,
          message: error.message,
        });
        reject(mapError(error));
      },
      HIGH_ACCURACY_OPTIONS,
    );
  });
}

const COARSE_SEED_OPTIONS = {
  enableHighAccuracy: false,
  timeout: 10_000,
  maximumAge: 60_000,
};

const WATCH_OPTIONS = {
  enableHighAccuracy: true,
  distanceFilter: 1,
  interval: 3_000,
  fastestInterval: 1_000,
  maximumAge: 10_000,
};

/**
 * Streams fixes until the returned unsubscribe is called.
 *
 * A quick low-accuracy reading seeds the stream so the map is usable at once,
 * and a watchdog reports a `timeout` error if nothing arrives in time — the
 * native watch has no timeout of its own and would otherwise wait forever.
 * The watch keeps running after the timeout, so a late fix still comes through.
 */
export async function watchFix(
  onFix: (fix: GpsFix) => void,
  onError: (error: LocationError) => void,
): Promise<() => void> {
  await ensurePermission();
  const startedAt = Date.now();
  let hasFix = false;
  let isActive = true;

  const watchdog = setTimeout(() => {
    if (!isActive || hasFix) {
      return;
    }
    logger.warn('No location fix before timeout', {
      elapsedMs: Date.now() - startedAt,
    });
    onError(
      new LocationError(
        'timeout',
        'Can’t get your location. Step outside or near a window, then tap Retry.',
      ),
    );
  }, FIELD_RULES.FIRST_FIX_TIMEOUT_MS);

  const deliver = (position: GeolocationResponse) => {
    if (!isActive) {
      return;
    }
    hasFix = true;
    clearTimeout(watchdog);
    onFix(toFix(position));
  };

  const watchId = Geolocation.watchPosition(
    deliver,
    error => {
      logger.warn('watchPosition failed', {
        code: error.code,
        message: error.message,
      });
      if (isActive) {
        onError(mapError(error));
      }
    },
    WATCH_OPTIONS,
  );

  Geolocation.getCurrentPosition(
    position => {
      // Only a seed: once the precise watch has reported, ignore the coarse read.
      if (!hasFix) {
        deliver(position);
      }
    },
    error =>
      logger.info('Coarse location seed unavailable', {
        code: error.code,
        message: error.message,
      }),
    COARSE_SEED_OPTIONS,
  );

  return () => {
    isActive = false;
    clearTimeout(watchdog);
    Geolocation.clearWatch(watchId);
  };
}

/** Best-effort fix for non-critical features (sorting by distance). Never throws. */
export async function tryGetFix(): Promise<GpsFix | null> {
  try {
    return await getCurrentFix();
  } catch {
    return null;
  }
}
