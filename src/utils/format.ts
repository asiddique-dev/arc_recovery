const PKR_GROUPING = /\B(?=(\d{3})+(?!\d))/g;

/** Formats a rupee amount with thousands separators: 12500 → "Rs 12,500". */
export function formatPKR(
  amount: number,
  options: { compact?: boolean } = {},
): string {
  if (!Number.isFinite(amount)) {
    return 'Rs —';
  }
  const rounded = Math.round(amount);
  if (options.compact && Math.abs(rounded) >= 100_000) {
    const lakhs = rounded / 100_000;
    return `Rs ${lakhs.toFixed(lakhs >= 10 ? 0 : 1)}L`;
  }
  if (options.compact && Math.abs(rounded) >= 1_000) {
    const thousands = rounded / 1_000;
    return `Rs ${thousands
      .toFixed(thousands >= 100 ? 0 : 1)
      .replace(/\.0$/, '')}K`;
  }
  const sign = rounded < 0 ? '-' : '';
  return `${sign}Rs ${String(Math.abs(rounded)).replace(PKR_GROUPING, ',')}`;
}

/** Number with grouping only (for inputs/previews). */
export function formatNumber(value: number): string {
  return String(Math.round(value)).replace(PKR_GROUPING, ',');
}

/** Parses user-typed money ("12,500") into a number; NaN when invalid. */
export function parseAmount(input: string): number {
  const cleaned = input.replace(/[^0-9.]/g, '');
  if (cleaned.length === 0) {
    return Number.NaN;
  }
  return Number(cleaned);
}

export function formatDistance(meters: number | null | undefined): string {
  if (meters == null || !Number.isFinite(meters)) {
    return '—';
  }
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(meters < 10_000 ? 1 : 0)} km`;
}

export function formatCoordinate(value: number): string {
  return value.toFixed(6);
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? '';
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return `${first}${last}`.toUpperCase();
}

export function pluralize(
  count: number,
  singular: string,
  plural = `${singular}s`,
): string {
  return `${count} ${count === 1 ? singular : plural}`;
}
