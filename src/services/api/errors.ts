export type ApiErrorKind =
  | 'network'
  | 'timeout'
  | 'unauthorized'
  | 'invalid_credentials'
  | 'validation'
  | 'server'
  | 'bad_response'
  | 'unknown';

const USER_MESSAGES: Record<ApiErrorKind, string> = {
  network: 'You appear to be offline. Check your connection and try again.',
  timeout: 'The server took too long to respond. Please try again.',
  unauthorized: 'Your session has expired. Please sign in again.',
  invalid_credentials: 'Incorrect email or password.',
  validation:
    'Some information was rejected by the server. Please review and try again.',
  server: 'Something went wrong on our side. Please try again shortly.',
  bad_response: 'Received an unexpected response from the server.',
  unknown: 'Something went wrong. Please try again.',
};

/** Error type surfaced to the UI. `message` is always safe to show to users. */
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly fieldErrors: Record<string, string[]> | null;

  constructor(
    kind: ApiErrorKind,
    options: {
      status?: number | null;
      message?: string;
      fieldErrors?: Record<string, string[]> | null;
      cause?: unknown;
    } = {},
  ) {
    super(options.message ?? USER_MESSAGES[kind]);
    this.name = 'ApiError';
    this.kind = kind;
    this.status = options.status ?? null;
    this.fieldErrors = options.fieldErrors ?? null;
    if (options.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }

  /** Retrying may succeed (sync queue uses this to decide on backoff vs. hard failure). */
  get isRetryable(): boolean {
    return (
      this.kind === 'network' ||
      this.kind === 'timeout' ||
      this.kind === 'server'
    );
  }
}

export function toUserMessage(err: unknown): string {
  if (err instanceof ApiError) {
    return err.message;
  }
  if (err instanceof Error && err.name !== 'Error') {
    // Domain errors (LocationError, CameraError…) carry user-safe messages.
    return err.message;
  }
  return USER_MESSAGES.unknown;
}
