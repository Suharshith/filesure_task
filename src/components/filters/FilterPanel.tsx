import { useId } from 'react';
import { Filter, RotateCcw, X } from 'lucide-react';
import type { AvailableFacets } from '../../services/filterService';
import type { SearchFilters } from '../../types/company';
import { StateFilter } from './StateFilter';
import { StatusFilter } from './StatusFilter';

interface FilterPanelProps {
  facets: AvailableFacets;
  filters: SearchFilters;
  activeCount: number;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
  onToggleState: (stateValue: string) => void;
  onToggleStatus: (statusValue: string) => void;
  onToggleEntityType: (entityCode: string) => void;
  onClearAll: () => void;
}

export function FilterPanel({
  facets,
  filters,
  activeCount,
  isMobileOpen,
  onCloseMobile,
  onToggleState,
  onToggleStatus,
  onToggleEntityType,
  onClearAll,
}: FilterPanelProps) {
  const entityHeadingId = useId();

  const content = (
    <div className="space-y-6">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 text-slate-600" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-slate-900">
            Filters
            {activeCount > 0 && (
              <span className="ml-2 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-700 px-1.5 text-xs font-medium text-white tabular-nums">
                {activeCount}
              </span>
            )}
          </h2>
        </div>

        <div className="flex items-center gap-1">
          {activeCount > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-xs font-medium text-blue-700 transition-colors hover:bg-blue-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Clear all
            </button>
          )}
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close filters panel"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <StatusFilter
        facets={facets.statuses}
        selected={filters.statuses}
        onToggle={onToggleStatus}
      />

      {facets.entityTypes.length > 0 && (
        <fieldset
          aria-labelledby={entityHeadingId}
          className="space-y-2 border-t border-slate-100 pt-5"
        >
          <legend
            id={entityHeadingId}
            className="text-xs font-semibold tracking-wider text-slate-500 uppercase"
          >
            Entity type
          </legend>
          <p className="text-[11px] text-slate-500">Parsed from CIN code</p>
          <div className="space-y-1">
            {facets.entityTypes.map((facet) => {
              const checked = filters.entityTypes.includes(facet.value);
              return (
                <label
                  key={facet.value}
                  className={`flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm transition-colors ${
                    checked
                      ? 'bg-blue-50 font-medium text-blue-900'
                      : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => onToggleEntityType(facet.value)}
                      className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                    />
                    <span className="truncate">{facet.label}</span>
                  </span>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {facet.count}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      )}

      <div className="border-t border-slate-100 pt-5">
        <StateFilter
          facets={facets.states}
          selected={filters.states}
          onToggle={onToggleState}
        />
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside
        aria-label="Filter companies"
        className="hidden rounded-xl border border-slate-200 bg-white p-5 lg:block lg:self-start"
      >
        {content}
      </aside>

      {/* Mobile / tablet drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter companies"
        >
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative ml-auto flex h-full w-full max-w-xs flex-col overflow-y-auto bg-white p-5 shadow-xl">
            {content}
            <div className="mt-6 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={onCloseMobile}
                className="min-h-11 w-full rounded-lg bg-[#0f2942] px-4 py-2 text-sm font-medium text-white hover:bg-[#163a5c]"
              >
                Show results
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
