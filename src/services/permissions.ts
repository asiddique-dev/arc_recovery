import {
  Linking,
  PermissionsAndroid,
  Platform,
  type Permission,
} from 'react-native';
import Geolocation from '@react-native-community/geolocation';
import { logger } from './logger';

export type PermissionResult = 'granted' | 'denied' | 'blocked';

async function requestAndroid(
  permission: Permission,
): Promise<PermissionResult> {
  try {
    const already = await PermissionsAndroid.check(permission);
    if (already) {
      return 'granted';
    }
    const result = await PermissionsAndroid.request(permission);
    if (result === PermissionsAndroid.RESULTS.GRANTED) {
      return 'granted';
    }
    return result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN
      ? 'blocked'
      : 'denied';
  } catch (err) {
    logger.error('Permission request failed', { permission, err });
    return 'denied';
  }
}

const LOCATION_PERMISSIONS: Permission[] = [
  PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
  PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
];

/**
 * Android 12+ ignores a FINE-only request, so FINE and COARSE are asked together.
 * Either grant is enough: the fused provider still yields a (less precise) fix
 * with approximate location only.
 */
async function requestAndroidLocation(): Promise<PermissionResult> {
  try {
    const checks = await Promise.all(
      LOCATION_PERMISSIONS.map(p => PermissionsAndroid.check(p)),
    );
    if (checks.some(Boolean)) {
      return 'granted';
    }
    const results = Object.values(
      await PermissionsAndroid.requestMultiple(LOCATION_PERMISSIONS),
    );
    if (results.includes(PermissionsAndroid.RESULTS.GRANTED)) {
      return 'granted';
    }
    return results.includes(PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN)
      ? 'blocked'
      : 'denied';
  } catch (err) {
    logger.error('Location permission request failed', { err });
    return 'denied';
  }
}

/** iOS shows its prompt only once; a later denial can only be undone in Settings. */
function requestIosLocation(): Promise<PermissionResult> {
  return new Promise(resolve => {
    Geolocation.requestAuthorization(
      () => resolve('granted'),
      error => {
        logger.warn('iOS location authorization failed', {
          code: error.code,
          message: error.message,
        });
        resolve(error.code === error.PERMISSION_DENIED ? 'blocked' : 'denied');
      },
    );
  });
}

export async function requestLocationPermission(): Promise<PermissionResult> {
  return Platform.OS === 'android'
    ? requestAndroidLocation()
    : requestIosLocation();
}

export async function requestCameraPermission(): Promise<PermissionResult> {
  if (Platform.OS !== 'android') {
    return 'granted';
  }
  return requestAndroid(PermissionsAndroid.PERMISSIONS.CAMERA);
}

export function openAppSettings(): void {
  Linking.openSettings().catch(err =>
    logger.warn('Could not open settings', { err }),
  );
}

export function openLocationSettings(): void {
  if (Platform.OS === 'android') {
    Linking.sendIntent('android.settings.LOCATION_SOURCE_SETTINGS').catch(() =>
      openAppSettings(),
    );
    return;
  }
  openAppSettings();
}
