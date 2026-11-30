import type { AccountView } from './use-accounts';

export type AccountFilter = 'all' | 'pending' | 'visited' | 'follow_up';
export type AccountSort = 'nearest' | 'amount' | 'overdue' | 'area';

export const SORT_OPTIONS: readonly { value: AccountSort; label: string }[] = [
  { value: 'nearest', label: 'Nearest first' },
  { value: 'amount', label: 'Highest balance' },
  { value: 'overdue', label: 'Most months overdue' },
  { value: 'area', label: 'Area (A–Z)' },
];

function matchesQuery(view: AccountView, query: string): boolean {
  if (!query) {
    return true;
  }
  const q = query.toLowerCase();
  const { account } = view;
  return (
    account.accountNumber.includes(q.replace(/\s/g, '')) ||
    account.customerName.toLowerCase().includes(q) ||
    account.address.toLowerCase().includes(q) ||
    (account.phone ?? '').includes(q)
  );
}

function compare(sort: AccountSort) {
  return (a: AccountView, b: AccountView): number => {
    switch (sort) {
      case 'nearest':
        if (a.distance == null && b.distance == null) {
          return b.account.outstanding.total - a.account.outstanding.total;
        }
        return (
          (a.distance ?? Number.POSITIVE_INFINITY) -
          (b.distance ?? Number.POSITIVE_INFINITY)
        );
      case 'amount':
        return b.account.outstanding.total - a.account.outstanding.total;
      case 'overdue':
        return b.account.monthsOverdue - a.account.monthsOverdue;
      case 'area':
        return (
          a.account.area.localeCompare(b.account.area) ||
          a.account.customerName.localeCompare(b.account.customerName)
        );
    }
  };
}

export function filterAccounts(
  views: readonly AccountView[],
  filter: AccountFilter,
  query: string,
  sort: AccountSort,
): AccountView[] {
  return views
    .filter(v => filter === 'all' || v.status === filter)
    .filter(v => matchesQuery(v, query.trim()))
    .sort(compare(sort));
}

export function countByStatus(
  views: readonly AccountView[],
): Record<AccountFilter, number> {
  return {
    all: views.length,
    pending: views.filter(v => v.status === 'pending').length,
    visited: views.filter(v => v.status === 'visited').length,
    follow_up: views.filter(v => v.status === 'follow_up').length,
  };
}
