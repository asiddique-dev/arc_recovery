import NetInfo from '@react-native-community/netinfo';
import { AppState } from 'react-native';
import { SYNC_RULES } from '../../config/env';
import { api, ApiError } from '../../services/api';
import { logger } from '../../services/logger';
import { queryClient, queryKeys } from '../../app/query-client';
import { useAuthStore } from '../auth/auth-store';
import { useOutboxStore } from './outbox-store';

let isSyncing = false;

/**
 * Uploads due outbox entries one at a time (oldest first). Safe to call from
 * anywhere at any frequency: concurrent calls coalesce into the running pass.
 */
export async function syncNow(
  options: { force?: boolean } = {},
): Promise<void> {
  if (isSyncing) {
    return;
  }
  const session = useAuthStore.getState().session;
  if (!session) {
    return;
  }
  const net = await NetInfo.fetch();
  if (net.isConnected === false) {
    return;
  }

  isSyncing = true;
  let uploaded = 0;
  try {
    const now = Date.now();
    const due = Object.values(useOutboxStore.getState().entries)
      .filter(e => e.visit.agentId === session.agent.id)
      .filter(
        e => e.status === 'pending' || (options.force && e.status === 'failed'),
      )
      .filter(e => options.force || e.nextAttemptAt <= now)
      .sort((a, b) => a.visit.createdAt.localeCompare(b.visit.createdAt));

    for (const entry of due) {
      const store = useOutboxStore.getState();
      store.markSyncing(entry.visit.id);
      try {
        await api.submitVisit(entry.visit);
        store.markSynced(entry.visit.id);
        uploaded += 1;
      } catch (err) {
        const apiError =
          err instanceof ApiError
            ? err
            : new ApiError('unknown', { cause: err });
        store.markFailed(
          entry.visit.id,
          apiError.message,
          apiError.isRetryable,
        );
        logger.warn('Visit upload failed', {
          visitId: entry.visit.id,
          kind: apiError.kind,
        });
        if (apiError.kind === 'network' || apiError.kind === 'unauthorized') {
          break; // No point hammering the rest of the queue.
        }
      }
    }
  } finally {
    isSyncing = false;
  }

  if (uploaded > 0) {
    queryClient.invalidateQueries({ queryKey: queryKeys.assignments });
  }
}

/** Starts automatic sync triggers; returns a disposer. */
export function startSyncEngine(): () => void {
  useOutboxStore.getState().resetInFlight();
  useOutboxStore.getState().pruneSynced();

  let wasConnected: boolean | null = null;
  const unsubscribeNet = NetInfo.addEventListener(state => {
    const connected = state.isConnected !== false;
    if (connected && wasConnected === false) {
      syncNow({ force: true });
    }
    wasConnected = connected;
  });

  const appStateSub = AppState.addEventListener('change', next => {
    if (next === 'active') {
      useAuthStore.getState().checkExpiry();
      syncNow();
    }
  });

  const interval = setInterval(() => {
    if (AppState.currentState === 'active') {
      syncNow();
    }
  }, SYNC_RULES.INTERVAL_MS);

  syncNow();

  return () => {
    unsubscribeNet();
    appStateSub.remove();
    clearInterval(interval);
  };
}
