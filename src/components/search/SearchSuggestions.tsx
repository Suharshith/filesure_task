import type { SearchResult } from '../../types/company';
import { StatusBadge } from '../common/Badge';
import { MatchIndicator } from './MatchIndicator';

interface SearchSuggestionsProps {
  suggestions: readonly SearchResult[];
  activeIndex: number;
  listboxId: string;
  onSelect: (result: SearchResult) => void;
  onHover: (index: number) => void;
}

export function SearchSuggestions({
  suggestions,
  activeIndex,
  listboxId,
  onSelect,
  onHover,
}: SearchSuggestionsProps) {
  if (suggestions.length === 0) return null;

  return (
    <ul
      id={listboxId}
      role="listbox"
      aria-label="Matching companies"
      className="absolute inset-x-0 top-full z-40 mt-1.5 max-h-96 overflow-y-auto rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg"
    >
      {suggestions.map((result, index) => {
        const isActive = index === activeIndex;
        const { company } = result;
        const showOldName =
          company.oldName &&
          (result.matchedField === 'old_name' || company.oldName.length > 0);

        return (
          <li
            key={company.recordKey}
            id={`${listboxId}-option-${index}`}
            role="option"
            aria-selected={isActive}
            onMouseEnter={() => onHover(index)}
            onMouseDown={(event) => {
              // Prevent input blur before selection completes
              event.preventDefault();
              onSelect(result);
            }}
            className={`flex cursor-pointer flex-col gap-1.5 border-b border-slate-100 px-4 py-3 last:border-b-0 sm:flex-row sm:items-center sm:justify-between ${
              isActive ? 'bg-blue-50/80' : 'hover:bg-slate-50'
            }`}
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-semibold text-slate-900">
                  {company.name}
                </span>
                <MatchIndicator
                  matchType={result.matchType}
                  label={result.matchLabel}
                  explanation={result.explanation}
                />
              </div>

              <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-600">
                <span className="font-mono text-slate-700">
                  {company.companyNumber}
                </span>
                <span>{company.state}</span>
                {company.incorporationYear && (
                  <span className="tabular-nums">Inc. {company.incorporationYear}</span>
                )}
              </div>

              {showOldName && (
                <p
                  className={`mt-1 text-xs ${
                    result.matchedField === 'old_name'
                      ? 'font-medium text-amber-800'
                      : 'text-slate-500'
                  }`}
                >
                  Formerly: {company.oldName}
                </p>
              )}
            </div>

            <div className="shrink-0 sm:pl-3">
              <StatusBadge status={company.status} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
