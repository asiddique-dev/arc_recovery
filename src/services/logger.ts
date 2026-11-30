/**
 * Minimal structured logger. In development it prints to the Metro console;
 * in release builds it keeps a small in-memory ring buffer (attachable to
 * crash/diagnostic reports later) and never prints.
 */
type Level = 'debug' | 'info' | 'warn' | 'error';

export interface LogEntry {
  level: Level;
  message: string;
  context?: Record<string, unknown>;
  at: string;
}

const MAX_BUFFER = 200;
const buffer: LogEntry[] = [];

function serializeError(err: unknown): unknown {
  if (err instanceof Error) {
    return { name: err.name, message: err.message };
  }
  return err;
}

function write(
  level: Level,
  message: string,
  context?: Record<string, unknown>,
): void {
  const safeContext = context
    ? Object.fromEntries(
        Object.entries(context).map(([k, v]) => [k, serializeError(v)]),
      )
    : undefined;
  const entry: LogEntry = {
    level,
    message,
    context: safeContext,
    at: new Date().toISOString(),
  };
  buffer.push(entry);
  if (buffer.length > MAX_BUFFER) {
    buffer.shift();
  }
  if (__DEV__) {
    const sink =
      level === 'error'
        ? console.error
        : level === 'warn'
        ? console.warn
        : console.info;
    sink(`[ARC:${level}] ${message}`, safeContext ?? '');
  }
}

export const logger = {
  debug: (message: string, context?: Record<string, unknown>) =>
    write('debug', message, context),
  info: (message: string, context?: Record<string, unknown>) =>
    write('info', message, context),
  warn: (message: string, context?: Record<string, unknown>) =>
    write('warn', message, context),
  error: (message: string, context?: Record<string, unknown>) =>
    write('error', message, context),
  recent: (): readonly LogEntry[] => buffer.slice(),
};
