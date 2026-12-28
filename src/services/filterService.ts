import type { Company, FilterFacet, SearchFilters, SearchResult } from '../types/company';

export const EMPTY_FILTERS: SearchFilters = {
  states: [],
  statuses: [],
  entityTypes: [],
};

export function hasActiveFilters(filters: SearchFilters): boolean {
  return (
    filters.states.length > 0 ||
    filters.statuses.length > 0 ||
    filters.entityTypes.length > 0
  );
}

export function countActiveFilters(filters: SearchFilters): number {
  return (
    filters.states.length +
    filters.statuses.length +
    filters.entityTypes.length
  );
}

export function matchesFilters(company: Company, filters: SearchFilters): boolean {
  if (filters.states.length > 0 && !filters.states.includes(company.state)) {
    return false;
  }

  if (filters.statuses.length > 0 && !filters.statuses.includes(company.status)) {
    return false;
  }

  if (filters.entityTypes.length > 0) {
    const code = company.entityTypeCode ?? 'UNKNOWN';
    if (!filters.entityTypes.includes(code)) {
      return false;
    }
  }

  return true;
}

export function applyFiltersToCompanies(
  companies: readonly Company[],
  filters: SearchFilters,
): Company[] {
  if (!hasActiveFilters(filters)) return [...companies];
  return companies.filter((company) => matchesFilters(company, filters));
}

export function applyFiltersToResults(
  results: readonly SearchResult[],
  filters: SearchFilters,
): SearchResult[] {
  if (!hasActiveFilters(filters)) return [...results];
  return results.filter((result) => matchesFilters(result.company, filters));
}

function buildSortedFacets(
  counts: Map<string, number>,
  labelForValue?: (value: string) => string,
): FilterFacet[] {
  return Array.from(counts.entries())
    .map(([value, count]) => ({
      value,
      label: labelForValue ? labelForValue(value) : value,
      count,
    }))
    .sort(
      (a, b) =>
        b.count - a.count || a.label.localeCompare(b.label, 'en-IN'),
    );
}

export interface AvailableFacets {
  readonly states: readonly FilterFacet[];
  readonly statuses: readonly FilterFacet[];
  readonly entityTypes: readonly FilterFacet[];
}

/**
 * Derives filter options directly from the actual CSV records.
 * Never hardcodes state/status options that don't exist in the dataset.
 */
export function buildFilterFacets(companies: readonly Company[]): AvailableFacets {
  const stateCounts = new Map<string, number>();
  const statusCounts = new Map<string, number>();
  const entityCounts = new Map<string, number>();
  const entityLabels = new Map<string, string>();

  for (const company of companies) {
    if (company.state) {
      stateCounts.set(company.state, (stateCounts.get(company.state) ?? 0) + 1);
    }
    if (company.status) {
      statusCounts.set(company.status, (statusCounts.get(company.status) ?? 0) + 1);
    }
    if (company.entityTypeCode) {
      entityCounts.set(
        company.entityTypeCode,
        (entityCounts.get(company.entityTypeCode) ?? 0) + 1,
      );
      if (company.entityTypeLabel) {
        entityLabels.set(company.entityTypeCode, company.entityTypeLabel);
      }
    }
  }

  return {
    states: buildSortedFacets(stateCounts),
    statuses: buildSortedFacets(statusCounts),
    entityTypes: buildSortedFacets(
      entityCounts,
      (code) => entityLabels.get(code) ?? code,
    ),
  };
}
