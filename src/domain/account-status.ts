import { FIELD_RULES } from '../config/env';
import {
  daysFromToday,
  isoDateKey,
  todayKey,
  type DateKey,
} from '../utils/dates';
import type { Account, OutcomeCode, Visit } from './types';

export type AccountStatus = 'pending' | 'visited' | 'follow_up';

export type FollowUpKind = 'promise' | 'revisit' | 'installment';

export interface FollowUp {
  id: string;
  kind: FollowUpKind;
  account: Account;
  visit: Visit;
  dueDate: DateKey;
  amount: number | null;
  /** Negative when overdue. */
  daysUntilDue: number;
}

export function latestVisit(visits: readonly Visit[]): Visit | null {
  let latest: Visit | null = null;
  for (const visit of visits) {
    if (!latest || visit.createdAt > latest.createdAt) {
      latest = visit;
    }
  }
  return latest;
}

/** The single follow-up commitment created by a visit, if any. */
export function followUpFromVisit(
  account: Account,
  visit: Visit,
): FollowUp | null {
  const { details } = visit;
  const base = { id: visit.id, account, visit };
  switch (details.outcome) {
    case 'promise_to_pay':
      return {
        ...base,
        kind: 'promise',
        dueDate: details.promisedDate,
        amount: details.amount,
        daysUntilDue: daysFromToday(details.promisedDate),
      };
    case 'nobody_home':
      return {
        ...base,
        kind: 'revisit',
        dueDate: details.revisitDate,
        amount: null,
        daysUntilDue: daysFromToday(details.revisitDate),
      };
    case 'installment_plan': {
      const first =
        details.downPayment > 0
          ? isoDateKey(visit.createdAt)
          : details.firstDueDate;
      const amount =
        details.downPayment > 0
          ? details.downPayment
          : details.schedule[0]?.amount ?? null;
      return {
        ...base,
        kind: 'installment',
        dueDate: first,
        amount,
        daysUntilDue: daysFromToday(first),
      };
    }
    default:
      return null;
  }
}

/** A promise whose date passed without the account being cleared. */
export function isBrokenPromise(
  account: Account,
  visit: Visit | null,
): boolean {
  return (
    visit?.details.outcome === 'promise_to_pay' &&
    daysFromToday(visit.details.promisedDate) < 0 &&
    account.outstanding.total > 0
  );
}

const CLOSING_OUTCOMES: readonly OutcomeCode[] = ['already_paid'];

export function deriveAccountStatus(
  account: Account,
  visits: readonly Visit[],
): AccountStatus {
  const latest = latestVisit(visits);
  if (!latest) {
    return 'pending';
  }
  const followUp = followUpFromVisit(account, latest);
  if (followUp && account.outstanding.total > 0) {
    return 'follow_up';
  }
  const ageDays = -daysFromToday(isoDateKey(latest.createdAt));
  if (
    ageDays <= FIELD_RULES.VISIT_CYCLE_DAYS ||
    CLOSING_OUTCOMES.includes(latest.details.outcome)
  ) {
    return 'visited';
  }
  return 'pending';
}

export function isVisitedToday(visits: readonly Visit[]): boolean {
  const today = todayKey();
  return visits.some(v => isoDateKey(v.createdAt) === today);
}
