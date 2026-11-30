import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../app/query-client';
import {
  deriveAccountStatus,
  followUpFromVisit,
  isBrokenPromise,
  latestVisit,
  type AccountStatus,
  type FollowUp,
} from '../../domain/account-status';
import type {
  Account,
  OutboxEntry,
  SyncStatus,
  Visit,
} from '../../domain/types';
import { api } from '../../services/api';
import { distanceMeters } from '../../utils/geo';
import { useAgent } from '../auth/auth-store';
import { useOutboxStore } from '../sync/outbox-store';
import { useLastFix } from './location-store';

export interface AccountView {
  account: Account;
  /** Server history merged with local (possibly unsynced) visits, newest first. */
  visits: Visit[];
  latest: Visit | null;
  status: AccountStatus;
  followUp: FollowUp | null;
  isBrokenPromise: boolean;
  distance: number | null;
}

export interface VisitRecord {
  visit: Visit;
  account: Account | null;
  syncStatus: SyncStatus;
  syncError: string | null;
}

export function useAssignmentsQuery() {
  const agent = useAgent();
  return useQuery({
    queryKey: [...queryKeys.assignments, agent?.id],
    queryFn: () => api.getAssignments(),
    enabled: agent != null,
  });
}

function useAgentOutbox(): OutboxEntry[] {
  const agent = useAgent();
  const entries = useOutboxStore(state => state.entries);
  return useMemo(
    () => Object.values(entries).filter(e => e.visit.agentId === agent?.id),
    [entries, agent?.id],
  );
}

function mergeVisits(
  server: readonly Visit[],
  local: readonly Visit[],
): Visit[] {
  const seen = new Set(server.map(v => v.id));
  return [...server, ...local.filter(v => !seen.has(v.id))].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );
}

export function useAccountViews(): {
  views: AccountView[];
  query: ReturnType<typeof useAssignmentsQuery>;
} {
  const query = useAssignmentsQuery();
  const outbox = useAgentOutbox();
  const fix = useLastFix();

  const views = useMemo(() => {
    const localByAccount = new Map<string, Visit[]>();
    outbox.forEach(({ visit }) => {
      localByAccount.set(visit.accountId, [
        ...(localByAccount.get(visit.accountId) ?? []),
        visit,
      ]);
    });
    return (query.data ?? []).map(account => {
      const visits = mergeVisits(
        account.visits,
        localByAccount.get(account.id) ?? [],
      );
      const latest = latestVisit(visits);
      const followUp = latest ? followUpFromVisit(account, latest) : null;
      return {
        account,
        visits,
        latest,
        status: deriveAccountStatus(account, visits),
        followUp: account.outstanding.total > 0 ? followUp : null,
        isBrokenPromise: isBrokenPromise(account, latest),
        distance:
          fix && account.location
            ? distanceMeters(fix, account.location)
            : null,
      };
    });
  }, [query.data, outbox, fix]);

  return { views, query };
}

export function useAccountView(accountId: string): AccountView | null {
  const { views } = useAccountViews();
  return views.find(v => v.account.id === accountId) ?? null;
}

/** Every visit this agent can see, with its upload state. */
export function useVisitRecords(): VisitRecord[] {
  const query = useAssignmentsQuery();
  const outbox = useAgentOutbox();

  return useMemo(() => {
    const accounts = new Map((query.data ?? []).map(a => [a.id, a]));
    const outboxById = new Map(outbox.map(e => [e.visit.id, e]));
    const serverVisits = (query.data ?? []).flatMap(a => a.visits);
    const merged = mergeVisits(
      serverVisits,
      outbox.map(e => e.visit),
    );
    return merged.map(visit => {
      const entry = outboxById.get(visit.id);
      return {
        // Prefer the local copy: it still holds on-device photo URIs.
        visit: entry?.visit ?? visit,
        account: accounts.get(visit.accountId) ?? null,
        syncStatus: entry?.status ?? 'synced',
        syncError: entry?.lastError ?? null,
      };
    });
  }, [query.data, outbox]);
}

export function useFollowUps(): FollowUp[] {
  const { views } = useAccountViews();
  return useMemo(
    () =>
      views
        .map(v => v.followUp)
        .filter((f): f is FollowUp => f != null)
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [views],
  );
}
