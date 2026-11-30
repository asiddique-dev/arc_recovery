import {
  addDays,
  differenceInCalendarDays,
  endOfMonth,
  format,
  formatDistanceToNowStrict,
  isToday,
  isTomorrow,
  isYesterday,
  parseISO,
  startOfDay,
} from 'date-fns';

/** Calendar dates are exchanged as "YYYY-MM-DD" strings (timezone-safe). */
export type DateKey = string;

export function toDateKey(date: Date): DateKey {
  return format(date, 'yyyy-MM-dd');
}

export function fromDateKey(key: DateKey): Date {
  return startOfDay(parseISO(key));
}

export function todayKey(): DateKey {
  return toDateKey(new Date());
}

export function addDaysKey(key: DateKey, days: number): DateKey {
  return toDateKey(addDays(fromDateKey(key), days));
}

export function daysFromToday(key: DateKey): number {
  return differenceInCalendarDays(fromDateKey(key), startOfDay(new Date()));
}

export function endOfMonthKey(): DateKey {
  return toDateKey(endOfMonth(new Date()));
}

/** "Today", "Tomorrow", "Mon, 12 Dec". */
export function formatDayLabel(key: DateKey): string {
  const date = fromDateKey(key);
  if (isToday(date)) {
    return 'Today';
  }
  if (isTomorrow(date)) {
    return 'Tomorrow';
  }
  if (isYesterday(date)) {
    return 'Yesterday';
  }
  return format(date, 'EEE, d MMM');
}

export function formatLongDate(key: DateKey): string {
  return format(fromDateKey(key), 'EEEE, d MMMM yyyy');
}

export function formatShortDate(key: DateKey): string {
  return format(fromDateKey(key), 'd MMM yyyy');
}

export function formatMonth(key: string): string {
  return format(parseISO(`${key}-01`), 'MMM');
}

export function formatTime(iso: string): string {
  return format(parseISO(iso), 'h:mm a');
}

export function formatDateTime(iso: string): string {
  return format(parseISO(iso), 'd MMM yyyy, h:mm a');
}

export function formatRelative(iso: string): string {
  return formatDistanceToNowStrict(parseISO(iso), { addSuffix: true });
}

export function isoDateKey(iso: string): DateKey {
  return toDateKey(parseISO(iso));
}

export function greeting(now = new Date()): string {
  const hour = now.getHours();
  if (hour < 12) {
    return 'Good morning';
  }
  if (hour < 17) {
    return 'Good afternoon';
  }
  return 'Good evening';
}

export function relativeDayPhrase(key: DateKey): string {
  const diff = daysFromToday(key);
  if (diff === 0) {
    return 'due today';
  }
  if (diff === 1) {
    return 'due tomorrow';
  }
  if (diff > 1) {
    return `in ${diff} days`;
  }
  if (diff === -1) {
    return '1 day overdue';
  }
  return `${Math.abs(diff)} days overdue`;
}
