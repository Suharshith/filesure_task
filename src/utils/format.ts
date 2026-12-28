const inrFullFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

/** Formats INR in full Indian grouping (e.g. ₹1,42,00,000). */
export function formatInrFull(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return 'Not available';
  return inrFullFormatter.format(amount);
}

/** Formats INR compactly in Indian units (Crore / Lakh) for scannable tables. */
export function formatInrCompact(amount: number | null): string {
  if (amount === null || !Number.isFinite(amount)) return 'Not available';
  if (amount >= 10_000_000) {
    return `₹${(amount / 10_000_000).toFixed(2)} Cr`;
  }
  if (amount >= 100_000) {
    return `₹${(amount / 100_000).toFixed(2)} L`;
  }
  return inrFullFormatter.format(amount);
}

/** Formats YYYY-MM-DD strings without timezone off-by-one drift. */
export function formatDate(isoDate: string): string {
  if (!isoDate) return 'Not available';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate.trim());
  if (!match) return isoDate;

  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(date.getTime())) return isoDate;

  return dateFormatter.format(date);
}

/** Formats search execution duration cleanly. */
export function formatDuration(durationMs: number): string {
  if (durationMs < 1) return '< 1 ms';
  return `${durationMs.toFixed(durationMs < 10 ? 1 : 0)} ms`;
}

/** Safe display fallback for optional CSV metadata. */
export function displayOrFallback(value: string | null | undefined): string {
  const trimmed = value?.trim();
  return trimmed ? trimmed : 'Not available';
}
