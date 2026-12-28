import { useCallback, useMemo, useState } from 'react';
import {
  EMPTY_FILTERS,
  buildFilterFacets,
  countActiveFilters,
  hasActiveFilters,
} from '../services/filterService';
import type { Company, SearchFilters } from '../types/company';

function toggleItem(list: readonly string[], item: string): readonly string[] {
  return list.includes(item) ? list.filter((v) => v !== item) : [...list, item];
}

export function useFilters(companies: readonly Company[]) {
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);

  const facets = useMemo(() => buildFilterFacets(companies), [companies]);

  const toggleState = useCallback((stateValue: string) => {
    setFilters((prev) => ({ ...prev, states: toggleItem(prev.states, stateValue) }));
  }, []);

  const toggleStatus = useCallback((statusValue: string) => {
    setFilters((prev) => ({ ...prev, statuses: toggleItem(prev.statuses, statusValue) }));
  }, []);

  const toggleEntityType = useCallback((entityCode: string) => {
    setFilters((prev) => ({
      ...prev,
      entityTypes: toggleItem(prev.entityTypes, entityCode),
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(EMPTY_FILTERS);
  }, []);

  const activeCount = useMemo(() => countActiveFilters(filters), [filters]);
  const isFiltered = useMemo(() => hasActiveFilters(filters), [filters]);

  return {
    filters,
    facets,
    activeCount,
    isFiltered,
    toggleState,
    toggleStatus,
    toggleEntityType,
    clearFilters,
  };
}
