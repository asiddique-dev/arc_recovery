import { useMemo } from 'react';
import { getOutcome } from '../../domain/catalog';
import { isoDateKey, todayKey } from '../../utils/dates';
import {
  useVisitRecords,
  useAccountViews,
  type AccountView,
  type VisitRecord,
} from '../accounts/use-accounts';

export interface TodayStats {
  visitsToday: number;
  promisedAmount: number;
  collectedAmount: number;
  installments: number;
  unreachable: number;
  recent: VisitRecord[];
  nextNearest: AccountView | null;
  pendingCount: number;
}

export function useTodayStats(): TodayStats {
  const records = useVisitRecords();
  const { views } = useAccountViews();

  return useMemo(() => {
    const today = todayKey();
    const todays = records.filter(r => isoDateKey(r.visit.createdAt) === today);
    let promisedAmount = 0;
    let collectedAmount = 0;
    let installments = 0;
    let unreachable = 0;
    todays.forEach(({ visit }) => {
      const { details } = visit;
      if (details.outcome === 'promise_to_pay') {
        promisedAmount += details.amount;
      } else if (details.outcome === 'payment_collected') {
        collectedAmount += details.amount;
      } else if (details.outcome === 'installment_plan') {
        installments += 1;
      }
      if (getOutcome(details.outcome).isUnreachable) {
        unreachable += 1;
      }
    });

    const pending = views.filter(v => v.status === 'pending');
    // Nearest first when we know where the agent is; otherwise the largest balance.
    const nextNearest =
      [...pending].sort((a, b) => {
        if (a.distance != null && b.distance != null) {
          return a.distance - b.distance;
        }
        if (a.distance != null) {
          return -1;
        }
        if (b.distance != null) {
          return 1;
        }
        return b.account.outstanding.total - a.account.outstanding.total;
      })[0] ?? null;

    return {
      visitsToday: todays.length,
      promisedAmount,
      collectedAmount,
      installments,
      unreachable,
      recent: todays.slice(0, 4),
      nextNearest,
      pendingCount: pending.length,
    };
  }, [records, views]);
}
