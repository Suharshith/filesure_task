import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Database } from 'lucide-react';
import { SEARCH_CONFIG } from './config/searchConfig';
import { useCompanies } from './hooks/useCompanies';
import { useCompanySearch } from './hooks/useCompanySearch';
import { useFilters } from './hooks/useFilters';
import {
  applyFiltersToCompanies,
  applyFiltersToResults,
} from './services/filterService';
import { sortSearchResults } from './services/rankingService';
import type { SearchResult, SortOption } from './types/company';
import { MainLayout } from './components/layout/MainLayout';
import { SearchBar } from './components/search/SearchBar';
import { SearchHistory } from './components/search/SearchHistory';
import { FilterPanel } from './components/filters/FilterPanel';
import { ResultsHeader } from './components/results/ResultsHeader';
import { CompanyTable, type DisplayRow } from './components/results/CompanyTable';
import { EmptyState } from './components/results/EmptyState';
import { NoResults } from './components/results/NoResults';
import { Pagination } from './components/common/Pagination';
import { Skeleton } from './components/common/Skeleton';
import { ErrorState } from './components/common/ErrorState';

export function App() {
  const { companies, quality, isLoading, error, retry } = useCompanies();
  const {
    query,
    setQuery,
    debouncedQuery,
    isDebouncing,
    liveValidation,
    searchResponse,
    suggestions,
    history,
    commitToHistory,
    clearHistory,
    applyQueryImmediately,
    clearQuery,
  } = useCompanySearch(companies);

  const {
    filters,
    facets,
    activeCount,
    isFiltered,
    toggleState,
    toggleStatus,
    toggleEntityType,
    clearFilters,
  } = useFilters(companies);

  const [isBrowsingAll, setIsBrowsingAll] = useState(false);
  const [sortOption, setSortOption] = useState<SortOption>('relevance');
  const [currentPage, setCurrentPage] = useState(1);
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(() => new Set());
  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  const hasActiveSearchQuery = debouncedQuery.trim().length > 0;
  const effectiveSort: SortOption =
    !hasActiveSearchQuery && sortOption === 'relevance' ? 'name_asc' : sortOption;

  // Reset to page 1 whenever query, filters, or sort order changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQuery, filters, effectiveSort, isBrowsingAll]);

  // Keep sort dropdown synchronized when clearing or starting a search
  useEffect(() => {
    if (hasActiveSearchQuery) {
      setSortOption('relevance');
    } else if (sortOption === 'relevance') {
      setSortOption('name_asc');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasActiveSearchQuery]);

  const entityTypeLabel = useCallback(
    (code: string) =>
      facets.entityTypes.find((facet) => facet.value === code)?.label ?? code,
    [facets.entityTypes],
  );

  // Build sorted display rows for both active search and directory browsing modes
  const displayRows: readonly DisplayRow[] = useMemo(() => {
    if (hasActiveSearchQuery) {
      const filtered = applyFiltersToResults(searchResponse.results, filters);
      return sortSearchResults(filtered, effectiveSort).map((searchResult) => ({
        company: searchResult.company,
        searchResult,
      }));
    }

    const filteredCompanies = applyFiltersToCompanies(companies, filters);
    const copy = [...filteredCompanies];

    switch (effectiveSort) {
      case 'name_desc':
        copy.sort(
          (a, b) =>
            b.name.localeCompare(a.name, 'en-IN') ||
            a.companyNumber.localeCompare(b.companyNumber, 'en-IN'),
        );
        break;
      case 'incorporated_desc':
        copy.sort(
          (a, b) =>
            b.incorporated.localeCompare(a.incorporated) ||
            a.companyNumber.localeCompare(b.companyNumber, 'en-IN'),
        );
        break;
      case 'incorporated_asc':
        copy.sort(
          (a, b) =>
            a.incorporated.localeCompare(b.incorporated) ||
            a.companyNumber.localeCompare(b.companyNumber, 'en-IN'),
        );
        break;
      case 'capital_desc':
        copy.sort(
          (a, b) =>
            (b.paidUpCapitalInr ?? -1) - (a.paidUpCapitalInr ?? -1) ||
            a.companyNumber.localeCompare(b.companyNumber, 'en-IN'),
        );
        break;
      case 'name_asc':
      case 'relevance':
      default:
        copy.sort(
          (a, b) =>
            a.name.localeCompare(b.name, 'en-IN') ||
            a.companyNumber.localeCompare(b.companyNumber, 'en-IN'),
        );
        break;
    }

    return copy.map((company) => ({ company }));
  }, [hasActiveSearchQuery, searchResponse.results, companies, filters, effectiveSort]);

  const totalPages = Math.max(1, Math.ceil(displayRows.length / SEARCH_CONFIG.pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRows = useMemo(() => {
    const start = (safePage - 1) * SEARCH_CONFIG.pageSize;
    return displayRows.slice(start, start + SEARCH_CONFIG.pageSize);
  }, [displayRows, safePage]);

  const handleToggleExpand = useCallback((recordKey: string) => {
    setExpandedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(recordKey)) {
        next.delete(recordKey);
      } else {
        next.add(recordKey);
      }
      return next;
    });
  }, []);

  const handleSelectSuggestion = useCallback(
    (result: SearchResult) => {
      // Populate with the exact CIN so the selected entity stays unambiguous
      applyQueryImmediately(result.company.companyNumber, true);
      setExpandedKeys(new Set([result.company.recordKey]));
    },
    [applyQueryImmediately],
  );

  const handleSubmit = useCallback(
    (value: string) => {
      applyQueryImmediately(value, true);
      if (value.trim()) {
        setIsBrowsingAll(false);
      }
    },
    [applyQueryImmediately],
  );

  const showResultsWorkspace = hasActiveSearchQuery || isFiltered || isBrowsingAll;
  const isDatasetEmpty = !isLoading && !error && companies.length === 0;
  const hasResultsWithoutFilters =
    hasActiveSearchQuery && searchResponse.results.length > 0 && displayRows.length === 0;

  return (
    <MainLayout totalRecords={companies.length} isLoading={isLoading}>
      {/* Hero / Search band */}
      <section
        aria-label="Company search"
        className="border-b border-slate-200 bg-white"
      >
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <div className="max-w-3xl">
            <h1 className="text-2xl font-bold tracking-tight text-[#0f2942] sm:text-3xl">
              Search Indian Company Records
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              Find companies by current legal name, former name, CIN, or registration number — with typo tolerance and clear match explanations.
            </p>
          </div>

          <div className="mt-6 max-w-3xl">
            <SearchBar
              query={query}
              onChange={(value) => {
                setQuery(value);
                if (!value.trim()) {
                  setExpandedKeys(new Set());
                }
              }}
              onSubmit={handleSubmit}
              onClear={() => {
                clearQuery();
                setExpandedKeys(new Set());
              }}
              onSelectSuggestion={handleSelectSuggestion}
              suggestions={suggestions}
              validation={liveValidation}
              isBusy={isLoading || isDebouncing}
              disabled={isLoading || Boolean(error) || isDatasetEmpty}
            />

            <SearchHistory
              history={history}
              onSelect={(item) => applyQueryImmediately(item, true)}
              onClear={clearHistory}
            />
          </div>
        </div>
      </section>

      {/* Main content area */}
      <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {quality && quality.warnings.length > 0 && !error && (
          <div
            role="status"
            className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
            <div>
              <p className="font-semibold">Dataset quality note</p>
              <ul className="mt-1 space-y-0.5">
                {quality.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {isLoading && <Skeleton />}

        {!isLoading && error && (
          <ErrorState message={error} onRetry={retry} />
        )}

        {isDatasetEmpty && (
          <div className="mx-auto max-w-xl rounded-xl border border-slate-200 bg-white p-8 text-center">
            <Database className="mx-auto mb-3 h-10 w-10 text-slate-400" aria-hidden="true" />
            <h2 className="text-base font-semibold text-slate-900">
              No company data available
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              The CSV dataset loaded successfully, but it contains zero company records.
            </p>
          </div>
        )}

        {!isLoading && !error && !isDatasetEmpty && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[232px_minmax(0,1fr)]">
            <FilterPanel
              facets={facets}
              filters={filters}
              activeCount={activeCount}
              isMobileOpen={isMobileFiltersOpen}
              onCloseMobile={() => setIsMobileFiltersOpen(false)}
              onToggleState={toggleState}
              onToggleStatus={toggleStatus}
              onToggleEntityType={toggleEntityType}
              onClearAll={clearFilters}
            />

            <div className="min-w-0">
              {!showResultsWorkspace ? (
                <div className="space-y-4">
                  <div className="flex justify-end lg:hidden">
                    <button
                      type="button"
                      onClick={() => setIsMobileFiltersOpen(true)}
                      className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Filter records
                    </button>
                  </div>
                  <EmptyState
                    totalRecords={companies.length}
                    onSelectExample={(example) => {
                      applyQueryImmediately(example, true);
                      commitToHistory(example);
                    }}
                    onBrowseAll={() => setIsBrowsingAll(true)}
                  />
                </div>
              ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
                  <ResultsHeader
                    totalCount={displayRows.length}
                    query={debouncedQuery}
                    durationMs={hasActiveSearchQuery ? searchResponse.durationMs : null}
                    sortOption={effectiveSort}
                    onSortChange={setSortOption}
                    filters={filters}
                    activeFilterCount={activeCount}
                    onOpenMobileFilters={() => setIsMobileFiltersOpen(true)}
                    onRemoveState={toggleState}
                    onRemoveStatus={toggleStatus}
                    onRemoveEntityType={toggleEntityType}
                    onClearAllFilters={clearFilters}
                    entityTypeLabel={entityTypeLabel}
                  />

                  {displayRows.length === 0 ? (
                    <div className="p-4 sm:p-6">
                      <NoResults
                        query={debouncedQuery}
                        identifierNotice={searchResponse.identifierNotice}
                        hasActiveFilters={isFiltered}
                        hasResultsWithoutFilters={hasResultsWithoutFilters}
                        onClearFilters={clearFilters}
                        onClearQuery={clearQuery}
                      />
                    </div>
                  ) : (
                    <>
                      <CompanyTable
                        rows={paginatedRows}
                        hasQuery={hasActiveSearchQuery}
                        expandedKeys={expandedKeys}
                        onToggleExpand={handleToggleExpand}
                      />

                      <Pagination
                        currentPage={safePage}
                        totalItems={displayRows.length}
                        pageSize={SEARCH_CONFIG.pageSize}
                        onPageChange={setCurrentPage}
                      />
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </MainLayout>
  );
}

export default App;
