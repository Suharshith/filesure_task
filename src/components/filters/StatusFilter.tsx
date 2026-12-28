import { useId } from 'react';
import type { FilterFacet } from '../../types/company';

interface StatusFilterProps {
  facets: readonly FilterFacet[];
  selected: readonly string[];
  onToggle: (statusValue: string) => void;
}

export function StatusFilter({ facets, selected, onToggle }: StatusFilterProps) {
  const headingId = useId();

  return (
    <fieldset aria-labelledby={headingId} className="space-y-2">
      <legend
        id={headingId}
        className="text-xs font-semibold tracking-wider text-slate-500 uppercase"
      >
        Company status
      </legend>
      <div className="space-y-1">
        {facets.map((facet) => {
          const checked = selected.includes(facet.value);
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
                  onChange={() => onToggle(facet.value)}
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
  );
}
