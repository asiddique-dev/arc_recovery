import type { z } from 'zod';
import { ENV } from '../../config/env';
import { logger } from '../logger';
import { ApiError } from './errors';

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface RequestOptions<T> {
  body?: unknown;
  formData?: FormData;
  headers?: Record<string, string>;
  timeoutMs?: number;
  /** Validates and types the (unwrapped) response at the trust boundary. */
  schema?: z.ZodType<T>;
  /** Skip attaching the bearer token (login). */
  anonymous?: boolean;
}

interface ClientHooks {
  getToken: () => string | null;
  onUnauthorized: () => void;
}

let hooks: ClientHooks = {
  getToken: () => null,
  onUnauthorized: () => undefined,
};

/** Wired once by the auth store so the client never imports app state directly. */
export function configureHttpClient(next: ClientHooks): void {
  hooks = next;
}

/** Laravel resources wrap payloads as `{ data: … }`; accept both shapes. */
function unwrap(payload: unknown): unknown {
  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as { data: unknown }).data;
  }
  return payload;
}

function errorFromStatus(status: number, payload: unknown): ApiError {
  const body = (payload ?? {}) as {
    message?: string;
    errors?: Record<string, string[]>;
  };
  if (status === 401) {
    return new ApiError('unauthorized', { status });
  }
  if (status === 422 || status === 400) {
    return new ApiError('validation', {
      status,
      fieldErrors: body.errors ?? null,
    });
  }
  if (status >= 500) {
    return new ApiError('server', { status });
  }
  return new ApiError('unknown', { status });
}

async function parseJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new ApiError('bad_response', { status: response.status, cause });
  }
}

export async function request<T>(
  method: Method,
  path: string,
  options: RequestOptions<T> = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    options.timeoutMs ?? ENV.REQUEST_TIMEOUT_MS,
  );
  const token = options.anonymous ? null : hooks.getToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.formData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response: Response;
  try {
    response = await fetch(`${ENV.API_BASE_URL}${path}`, {
      method,
      headers,
      body:
        options.formData ??
        (options.body !== undefined ? JSON.stringify(options.body) : undefined),
      signal: controller.signal,
    });
  } catch (cause) {
    const aborted = controller.signal.aborted;
    logger.warn('HTTP request failed', { method, path, aborted });
    throw new ApiError(aborted ? 'timeout' : 'network', { cause });
  } finally {
    clearTimeout(timeout);
  }

  const payload = await parseJson(response);
  if (!response.ok) {
    const error = errorFromStatus(response.status, payload);
    logger.warn('HTTP error response', {
      method,
      path,
      status: response.status,
      kind: error.kind,
    });
    if (error.kind === 'unauthorized' && !options.anonymous) {
      hooks.onUnauthorized();
    }
    throw error;
  }

  const data = unwrap(payload);
  if (!options.schema) {
    return data as T;
  }
  const parsed = options.schema.safeParse(data);
  if (!parsed.success) {
    logger.error('Response failed schema validation', {
      method,
      path,
      issues: parsed.error.issues.slice(0, 5),
    });
    throw new ApiError('bad_response', { status: response.status });
  }
  return parsed.data;
}
