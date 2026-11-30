import * as Keychain from 'react-native-keychain';
import { logger } from './logger';

/**
 * Session tokens are kept in the Android Keystore / iOS Keychain rather than
 * MMKV so they are encrypted at rest with a hardware-backed key.
 */
const SESSION_SERVICE = 'com.arc.recovery.session';

export async function saveSecret(value: string): Promise<void> {
  try {
    await Keychain.setGenericPassword('session', value, {
      service: SESSION_SERVICE,
    });
  } catch (err) {
    logger.error('Failed to store session securely', { err });
    throw new Error('Could not save your session on this device.');
  }
}

export async function readSecret(): Promise<string | null> {
  try {
    const result = await Keychain.getGenericPassword({
      service: SESSION_SERVICE,
    });
    return result ? result.password : null;
  } catch (err) {
    logger.error('Failed to read secure session', { err });
    return null;
  }
}

export async function clearSecret(): Promise<void> {
  try {
    await Keychain.resetGenericPassword({ service: SESSION_SERVICE });
  } catch (err) {
    logger.warn('Failed to clear secure session', { err });
  }
}
