import { Linking } from 'react-native';
import type { LatLng } from '../utils/geo';
import { logger } from './logger';

async function openFirst(urls: string[]): Promise<boolean> {
  for (const url of urls) {
    try {
      await Linking.openURL(url);
      return true;
    } catch {
      // Try the next handler.
    }
  }
  logger.warn('No app could handle external link', { urls });
  return false;
}

/** Turn-by-turn directions in Google Maps (or any maps app as fallback). */
export function openDirections(
  destination: LatLng | null,
  address: string,
): Promise<boolean> {
  if (destination) {
    const { latitude, longitude } = destination;
    return openFirst([
      `google.navigation:q=${latitude},${longitude}`,
      `geo:${latitude},${longitude}?q=${latitude},${longitude}`,
      `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
    ]);
  }
  const query = encodeURIComponent(address);
  return openFirst([
    `geo:0,0?q=${query}`,
    `https://www.google.com/maps/search/?api=1&query=${query}`,
  ]);
}

export function callNumber(phone: string): Promise<boolean> {
  return openFirst([`tel:${phone.replace(/[^\d+]/g, '')}`]);
}
