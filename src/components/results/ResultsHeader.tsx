import { SlidersHorizontal, X } from 'lucide-react';
import type { SearchFilters, SortOption } from '../../types/company';
import { formatDuration } from '../../utils/format';

interface ResultsHeaderProps {
  totalCount: number;
  query: string;
  durationMs: number | null;
  sortOption: SortOption;
  onSortChange: (option: SortOption) => void;
  filters: SearchFilters;
  activeFilterCount: number;
  onOpenMobileFilters: () => void;
  onRemoveState: (value: string) => void;
  onRemoveStatus: (value: string) => void;
  onRemoveEntityType: (value: string) => void;
  onClearAllFilters: () => void;
  entityTypeLabel: (code: string) => string;
}

export function ResultsHeader({
  totalCount,
  query,
  durationMs,
  sortOption,
  onSortChange,
  filters,
  activeFilterCount,
  onOpenMobileFilters,
  onRemoveState,
  onRemoveStatus,
  onRemoveEntityType,
  onClearAllFilters,
  entityTypeLabel,
}: ResultsHeaderProps) {
  const hasQuery = query.trim().length > 0;

  return (
    <div className="border-b border-slate-200 bg-white px-4 py-3.5 sm:px-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div role="status" aria-live="polite" className="min-w-0">
          <p className="text-sm font-medium text-slate-900 tabular-nums">
            {totalCount} {totalCount === 1 ? 'company' : 'companies'}
            {hasQuery ? (
              <span className="font-normal text-slate-600">
                {' '}matching <span className="font-medium text-slate-800">“{query.trim()}”</span>
              </span>
            ) : (
              <span className="font-normal text-slate-600"> indexed</span>
            )}
            {hasQuery && durationMs !== null && (
              <span className="ml-2 text-xs font-normal text-slate-500">
                ({formatDuration(durationMs)})
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenMobileFilters}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 lg:hidden"
          >
            <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-700 px-1.5 text-xs font-medium text-white tabular-nums">
                {activeFilterCount}
              </span>
            )}
          </button>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <span className="hidden sm:inline">Sort</span>
            <select
              value={sortOption}
              onChange={(event) => onSortChange(event.target.value as SortOption)}
              aria-label="Sort results"
              className="min-h-10 rounded-lg border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-800 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            >
              {hasQuery && <option value="relevance">Relevance</option>}
              <option value="name_asc">Name (A–Z)</option>
              <option value="name_desc">Name (Z–A)</option>
              <option value="incorporated_desc">Newest first</option>
              <option value="incorporated_asc">Oldest first</option>
              <option value="capital_desc">Highest capital</option>
            </select>
          </label>
        </div>
      </div>

      {activeFilterCount > 0 && (
        <div
          className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3"
          aria-label="Active filters"
        >
          {filters.statuses.map((status) => (
            <button
              key={`status-${status}`}
              type="button"
              onClick={() => onRemoveStatus(status)}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 transition-colors hover:bg-blue-100"
              aria-label={`Remove status filter ${status}`}
            >
              <span>Status: {status}</span>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ))}

          {filters.entityTypes.map((code) => (
            <button
              key={`entity-${code}`}
              type="button"
              onClick={() => onRemoveEntityType(code)}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 transition-colors hover:bg-blue-100"
              aria-label={`Remove entity type filter ${entityTypeLabel(code)}`}
            >
              <span>{entityTypeLabel(code)}</span>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ))}

          {filters.states.map((state) => (
            <button
              key={`state-${state}`}
              type="button"
              onClick={() => onRemoveState(state)}
              className="inline-flex min-h-8 items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900 transition-colors hover:bg-blue-100"
              aria-label={`Remove state filter ${state}`}
            >
              <span>{state}</span>
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ))}

          <button
            type="button"
            onClick={onClearAllFilters}
            className="ml-1 inline-flex min-h-8 items-center rounded-md px-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            Clear all
          </button>
        </div>
      )}
    </div>
  );
}
