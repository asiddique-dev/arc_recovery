import type { Account } from '../../../domain/types';
import type { QuickDate } from '../../../components/DateField';
import { addDaysKey, endOfMonthKey, todayKey } from '../../../utils/dates';
import type { DraftFields, VisitDraft } from '../draft-store';
import type { FieldErrors } from '../visit-validation';

export interface OutcomeFormProps {
  draft: VisitDraft;
  account: Account;
  errors: FieldErrors;
  setFields: (fields: Partial<DraftFields>) => void;
}

export function futureQuickDates(): QuickDate[] {
  const today = todayKey();
  const monthEnd = endOfMonthKey();
  const dates: QuickDate[] = [
    { label: 'Tomorrow', value: addDaysKey(today, 1) },
    { label: 'In 3 days', value: addDaysKey(today, 3) },
    { label: 'Next week', value: addDaysKey(today, 7) },
  ];
  if (monthEnd > addDaysKey(today, 7)) {
    dates.push({ label: 'Month end', value: monthEnd });
  }
  return dates;
}

/** Keeps only digits for money inputs while typing. */
export function digitsOnly(text: string): string {
  return text.replace(/[^0-9]/g, '').slice(0, 9);
}
