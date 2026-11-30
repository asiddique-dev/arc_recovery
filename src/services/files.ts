import * as RNFS from '@dr.pogodin/react-native-fs';
import { logger } from './logger';

/** Evidence photos live in app-private documents (not cache) until synced. */
const EVIDENCE_DIR = `${RNFS.DocumentDirectoryPath}/evidence`;

function stripScheme(uri: string): string {
  return uri.replace(/^file:\/\//, '');
}

export function toFileUri(path: string): string {
  return path.startsWith('file://') ? path : `file://${path}`;
}

/** Moves a temp camera capture into persistent storage; returns a file:// URI. */
export async function persistPhoto(
  tempUri: string,
  fileName: string,
): Promise<string> {
  const target = `${EVIDENCE_DIR}/${fileName}`;
  try {
    await RNFS.mkdir(EVIDENCE_DIR);
    await RNFS.moveFile(stripScheme(tempUri), target);
    return toFileUri(target);
  } catch (err) {
    logger.error('Failed to persist evidence photo', { err, fileName });
    throw new Error(
      'Could not save the photo on this device. Check free storage and try again.',
    );
  }
}

export async function deleteFile(uri: string): Promise<void> {
  try {
    const path = stripScheme(uri);
    if (await RNFS.exists(path)) {
      await RNFS.unlink(path);
    }
  } catch (err) {
    logger.warn('Failed to delete file', { err, uri });
  }
}

export async function clearEvidence(): Promise<void> {
  try {
    if (await RNFS.exists(EVIDENCE_DIR)) {
      await RNFS.unlink(EVIDENCE_DIR);
    }
  } catch (err) {
    logger.warn('Failed to clear evidence directory', { err });
  }
}
