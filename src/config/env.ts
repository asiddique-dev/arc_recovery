/**
 * Central runtime configuration.
 *
 * To go live: set API_MODE to 'live' and API_BASE_URL to the backend URL.
 * Nothing else in the app needs to change — every network call goes through
 * the RecoveryApi interface selected in `services/api/index.ts`.
 */
export type ApiMode = 'demo' | 'live';

export const ENV = {
  API_MODE: 'demo' as ApiMode,
  API_BASE_URL: 'https://api.example.com/api/v1',
  REQUEST_TIMEOUT_MS: 20_000,
  UPLOAD_TIMEOUT_MS: 60_000,
  APP_VERSION: '1.0.0',
} as const;

export const isDemoMode = ENV.API_MODE === 'demo';

/** Field-operation thresholds (business rules, tune with operations team). */
export const FIELD_RULES = {
  /** Warn when the pinned point is further than this from the registered address. */
  LOCATION_MISMATCH_METERS: 150,
  /** GPS fix is considered "good" at or under this accuracy radius. */
  GOOD_ACCURACY_METERS: 25,
  /** Show a "can't get a fix" error (with Retry) if no position arrives in this time. */
  FIRST_FIX_TIMEOUT_MS: 20_000,
  /** Promise-to-pay dates must fall within this many days. */
  MAX_PROMISE_DAYS: 60,
  /** Revisit dates must fall within this many days. */
  MAX_REVISIT_DAYS: 30,
  MIN_INSTALLMENTS: 2,
  MAX_INSTALLMENTS: 12,
  MAX_EXTRA_PHOTOS: 3,
  /** A visit counts towards "visited" status for this many days. */
  VISIT_CYCLE_DAYS: 30,
} as const;

export const SYNC_RULES = {
  INTERVAL_MS: 60_000,
  BASE_BACKOFF_MS: 5_000,
  MAX_BACKOFF_MS: 5 * 60_000,
} as const;

export const DEMO_CREDENTIALS = {
  email: 'demo@arc.com',
  password: '123456',
} as const;
