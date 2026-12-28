import { RotateCcw, SearchX } from 'lucide-react';

interface NoResultsProps {
  query: string;
  identifierNotice: string | null;
  hasActiveFilters: boolean;
  hasResultsWithoutFilters: boolean;
  onClearFilters: () => void;
  onClearQuery: () => void;
}

export function NoResults({
  query,
  identifierNotice,
  hasActiveFilters,
  hasResultsWithoutFilters,
  onClearFilters,
  onClearQuery,
}: NoResultsProps) {
  const trimmed = query.trim();

  return (
    <div className="rounded-xl border border-slate-200 bg-white px-5 py-10 text-center sm:px-8">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        <SearchX className="h-6 w-6" aria-hidden="true" />
      </div>

      <h2 className="text-base font-semibold text-slate-900">
        No companies found
      </h2>

      {identifierNotice ? (
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-amber-800">
          {identifierNotice}
        </p>
      ) : hasActiveFilters && hasResultsWithoutFilters ? (
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
          Matching records exist for <span className="font-medium text-slate-800">“{trimmed}”</span>,
          but none satisfy the currently selected filters.
        </p>
      ) : (
        <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-slate-600">
          {trimmed
            ? `No records matched “${trimmed}”.`
            : 'No companies match your currently selected filters.'}
        </p>
      )}

      <ul className="mx-auto mt-4 max-w-md space-y-1.5 text-left text-xs text-slate-600">
        <li>• Check the spelling or try fewer words (e.g. brand name only).</li>
        <li>• Try searching by a previous company name (including Pvt Ltd).</li>
        <li>• Search using a 21-character CIN or 6-digit registration number.</li>
        {hasActiveFilters && (
          <li>• Remove one or more State, Status, or Entity Type filters.</li>
        )}
      </ul>

      <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
        {hasActiveFilters && (
          <button
            type="button"
            onClick={onClearFilters}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#0f2942] px-4 text-sm font-medium text-white transition-colors hover:bg-[#163a5c]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Clear filters
          </button>
        )}
        {trimmed && (
          <button
            type="button"
            onClick={onClearQuery}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Clear search
          </button>
        )}
      </div>
    </div>
  );
}
