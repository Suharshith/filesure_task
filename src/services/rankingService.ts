import type { SearchResult, SortOption } from '../types/company';

/**
 * Deterministic comparator for search results.
 * Ordering guarantees:
 * 1. Explicit ranking tier (exact CIN > exact name > exact old name > prefix > fuzzy > token)
 * 2. Calibrated relevance score (desc)
 * 3. Raw exact match bonus (desc) — prioritizes literal "(India)" over "India"
 * 4. Company name (asc)
 * 5. Incorporation year (asc)
 * 6. Company number (asc) — unique primary key guarantees total deterministic order
 */
export function compareByRelevance(a: SearchResult, b: SearchResult): number {
  if (a.breakdown.tier !== b.breakdown.tier) {
    return a.breakdown.tier - b.breakdown.tier;
  }

  const scoreDiff = b.score - a.score;
  if (Math.abs(scoreDiff) > 1e-6) {
    return scoreDiff;
  }

  const bonusDiff = b.breakdown.rawExactBonus - a.breakdown.rawExactBonus;
  if (Math.abs(bonusDiff) > 1e-6) {
    return bonusDiff;
  }

  const nameDiff = a.company.name.localeCompare(b.company.name, 'en-IN');
  if (nameDiff !== 0) return nameDiff;

  const yearA = a.company.incorporationYear ?? Number.MAX_SAFE_INTEGER;
  const yearB = b.company.incorporationYear ?? Number.MAX_SAFE_INTEGER;
  if (yearA !== yearB) return yearA - yearB;

  return a.company.companyNumber.localeCompare(b.company.companyNumber, 'en-IN');
}

/** Sorts SearchResult items using the user's selected sort option deterministically. */
export function sortSearchResults(
  results: readonly SearchResult[],
  sortOption: SortOption,
): SearchResult[] {
  const copy = [...results];

  switch (sortOption) {
    case 'relevance':
      return copy.sort(compareByRelevance);
    case 'name_asc':
      return copy.sort(
        (a, b) =>
          a.company.name.localeCompare(b.company.name, 'en-IN') ||
          a.company.companyNumber.localeCompare(b.company.companyNumber, 'en-IN'),
      );
    case 'name_desc':
      return copy.sort(
        (a, b) =>
          b.company.name.localeCompare(a.company.name, 'en-IN') ||
          a.company.companyNumber.localeCompare(b.company.companyNumber, 'en-IN'),
      );
    case 'incorporated_desc':
      return copy.sort(
        (a, b) =>
          b.company.incorporated.localeCompare(a.company.incorporated) ||
          a.company.companyNumber.localeCompare(b.company.companyNumber, 'en-IN'),
      );
    case 'incorporated_asc':
      return copy.sort(
        (a, b) =>
          a.company.incorporated.localeCompare(b.company.incorporated) ||
          a.company.companyNumber.localeCompare(b.company.companyNumber, 'en-IN'),
      );
    case 'capital_desc':
      return copy.sort(
        (a, b) =>
          (b.company.paidUpCapitalInr ?? -1) - (a.company.paidUpCapitalInr ?? -1) ||
          a.company.companyNumber.localeCompare(b.company.companyNumber, 'en-IN'),
      );
  }
}

/**
 * Keeps only the highest-priority match per unique company recordKey so no
 * company appears twice across exact, prefix, fuzzy, and token paths.
 */
export function upsertBestCandidate(
  candidates: Map<string, SearchResult>,
  incoming: SearchResult,
): void {
  const existing = candidates.get(incoming.company.recordKey);
  if (!existing || compareByRelevance(incoming, existing) < 0) {
    candidates.set(incoming.company.recordKey, incoming);
  }
}
