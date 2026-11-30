import { addMonths, format } from 'date-fns';
import { fromDateKey, type DateKey } from '../utils/dates';
import type { InstallmentLine } from './types';

export interface InstallmentInput {
  totalAmount: number;
  downPayment: number;
  count: number;
  firstDueDate: DateKey;
}

/** Monthly amounts are rounded to whole rupees; any remainder lands on the last line. */
export function buildInstallmentSchedule(
  input: InstallmentInput,
): InstallmentLine[] {
  const { totalAmount, downPayment, count, firstDueDate } = input;
  const financed = Math.max(
    0,
    Math.round(totalAmount - Math.max(0, downPayment)),
  );
  if (count < 1 || financed === 0) {
    return [];
  }
  const base = Math.floor(financed / count);
  const remainder = financed - base * count;
  const start = fromDateKey(firstDueDate);
  return Array.from({ length: count }, (_, i) => ({
    index: i + 1,
    dueDate: format(addMonths(start, i), 'yyyy-MM-dd'),
    amount: i === count - 1 ? base + remainder : base,
  }));
}

export function scheduleTotal(schedule: readonly InstallmentLine[]): number {
  return schedule.reduce((sum, line) => sum + line.amount, 0);
}
