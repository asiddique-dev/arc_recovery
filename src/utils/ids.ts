import 'react-native-get-random-values';

/**
 * RFC 4122 v4 UUID from the platform CSPRNG. Used as the client-side
 * idempotency key so retried uploads never create duplicate visits.
 */
export function uuidV4(): string {
  const bytes = new Uint8Array(16);
  // Polyfilled onto the global by react-native-get-random-values.
  (
    globalThis as unknown as {
      crypto: { getRandomValues: (a: Uint8Array) => Uint8Array };
    }
  ).crypto.getRandomValues(bytes);
  // Set the RFC 4122 version (4) and variant bits.
  /* eslint-disable no-bitwise */
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  /* eslint-enable no-bitwise */
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(
    12,
    16,
  )}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}
