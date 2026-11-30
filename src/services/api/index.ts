import { ENV } from '../../config/env';
import { DemoRecoveryApi } from './demo/mock-api';
import { LiveRecoveryApi } from './live-api';
import type { RecoveryApi } from './types';

export const api: RecoveryApi =
  ENV.API_MODE === 'live' ? new LiveRecoveryApi() : new DemoRecoveryApi();

export { ApiError, toUserMessage } from './errors';
export { configureHttpClient } from './http-client';
export type { RecoveryApi } from './types';
