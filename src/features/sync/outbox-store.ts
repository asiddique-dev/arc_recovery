import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SYNC_RULES } from '../../config/env';
import type { OutboxEntry, Visit } from '../../domain/types';
import { zustandStorage } from '../../services/storage';
import { deleteFile } from '../../services/files';

/** Synced visits (and their photos) are kept on-device this long for the Activity history. */
const SYNCED_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

interface OutboxState {
  entries: Record<string, OutboxEntry>;
  lastSyncAt: string | null;
  enqueue: (visit: Visit) => void;
  markSyncing: (id: string) => void;
  markSynced: (id: string) => void;
  markFailed: (id: string, error: string, retryable: boolean) => void;
  retryNow: (id: string) => void;
  resetInFlight: () => void;
  pruneSynced: () => void;
  clearAll: () => void;
}

function backoffDelay(attempts: number): number {
  return Math.min(
    SYNC_RULES.BASE_BACKOFF_MS * 2 ** Math.max(0, attempts - 1),
    SYNC_RULES.MAX_BACKOFF_MS,
  );
}

function update(
  entries: Record<string, OutboxEntry>,
  id: string,
  patch: (entry: OutboxEntry) => Partial<OutboxEntry>,
): Record<string, OutboxEntry> {
  const entry = entries[id];
  if (!entry) {
    return entries;
  }
  return { ...entries, [id]: { ...entry, ...patch(entry) } };
}

export const useOutboxStore = create<OutboxState>()(
  persist(
    set => ({
      entries: {},
      lastSyncAt: null,

      enqueue: visit =>
        set(state => ({
          entries: {
            ...state.entries,
            [visit.id]: {
              visit,
              status: 'pending',
              attempts: 0,
              lastError: null,
              nextAttemptAt: 0,
              syncedAt: null,
            },
          },
        })),

      markSyncing: id =>
        set(state => ({
          entries: update(state.entries, id, () => ({ status: 'syncing' })),
        })),

      markSynced: id =>
        set(state => {
          const now = new Date().toISOString();
          return {
            entries: update(state.entries, id, () => ({
              status: 'synced',
              syncedAt: now,
              lastError: null,
            })),
            lastSyncAt: now,
          };
        }),

      markFailed: (id, error, retryable) =>
        set(state => ({
          entries: update(state.entries, id, entry => {
            const attempts = entry.attempts + 1;
            return {
              status: retryable ? 'pending' : 'failed',
              attempts,
              lastError: error,
              nextAttemptAt: Date.now() + backoffDelay(attempts),
            };
          }),
        })),

      retryNow: id =>
        set(state => ({
          entries: update(state.entries, id, () => ({
            status: 'pending',
            nextAttemptAt: 0,
          })),
        })),

      // Entries stuck in "syncing" after an app kill must be retried on next launch.
      resetInFlight: () =>
        set(state => ({
          entries: Object.fromEntries(
            Object.entries(state.entries).map(([id, entry]) => [
              id,
              entry.status === 'syncing'
                ? { ...entry, status: 'pending' as const }
                : entry,
            ]),
          ),
        })),

      pruneSynced: () =>
        set(state => {
          const cutoff = Date.now() - SYNCED_RETENTION_MS;
          const expired = Object.values(state.entries).filter(
            e =>
              e.status === 'synced' &&
              e.syncedAt != null &&
              Date.parse(e.syncedAt) < cutoff,
          );
          if (expired.length === 0) {
            return state;
          }
          expired.forEach(e =>
            e.visit.photos.forEach(p => p.uri && deleteFile(p.uri)),
          );
          const expiredIds = new Set(expired.map(e => e.visit.id));
          return {
            entries: Object.fromEntries(
              Object.entries(state.entries).filter(
                ([id]) => !expiredIds.has(id),
              ),
            ),
          };
        }),

      clearAll: () => set({ entries: {}, lastSyncAt: null }),
    }),
    { name: 'outbox', storage: zustandStorage, version: 1 },
  ),
);

export function selectPendingCount(state: OutboxState): number {
  return Object.values(state.entries).filter(e => e.status !== 'synced').length;
}
