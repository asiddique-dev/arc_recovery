import { launchCamera } from 'react-native-image-picker';
import { requestCameraPermission } from './permissions';
import { persistPhoto } from './files';
import { logger } from './logger';
import { uuidV4 } from '../utils/ids';

export interface CapturedPhoto {
  id: string;
  uri: string;
  width: number;
  height: number;
  takenAt: string;
}

export type CameraErrorCode =
  | 'permission_denied'
  | 'permission_blocked'
  | 'unavailable'
  | 'failed';

export class CameraError extends Error {
  constructor(public readonly code: CameraErrorCode, message: string) {
    super(message);
    this.name = 'CameraError';
  }
}

/** Long edge in px; keeps evidence legible while uploads stay ~250–500 KB. */
const MAX_DIMENSION = 1600;
const JPEG_QUALITY = 0.7;

/** Opens the camera; resolves null when the agent cancels. */
export async function capturePhoto(): Promise<CapturedPhoto | null> {
  const permission = await requestCameraPermission();
  if (permission === 'blocked') {
    throw new CameraError(
      'permission_blocked',
      'Camera access is blocked. Enable it in Settings.',
    );
  }
  if (permission !== 'granted') {
    throw new CameraError(
      'permission_denied',
      'Camera permission is required to capture evidence.',
    );
  }

  const result = await launchCamera({
    mediaType: 'photo',
    maxWidth: MAX_DIMENSION,
    maxHeight: MAX_DIMENSION,
    quality: JPEG_QUALITY,
    saveToPhotos: false,
    cameraType: 'back',
  });

  if (result.didCancel) {
    return null;
  }
  if (result.errorCode) {
    logger.error('Camera capture failed', {
      code: result.errorCode,
      message: result.errorMessage,
    });
    throw new CameraError(
      result.errorCode === 'camera_unavailable' ? 'unavailable' : 'failed',
      result.errorCode === 'camera_unavailable'
        ? 'No camera is available on this device.'
        : 'Could not capture the photo. Please try again.',
    );
  }

  const asset = result.assets?.[0];
  if (!asset?.uri) {
    throw new CameraError(
      'failed',
      'The camera returned no photo. Please try again.',
    );
  }

  const id = uuidV4();
  const uri = await persistPhoto(asset.uri, `${id}.jpg`);
  return {
    id,
    uri,
    width: asset.width ?? 0,
    height: asset.height ?? 0,
    takenAt: new Date().toISOString(),
  };
}
