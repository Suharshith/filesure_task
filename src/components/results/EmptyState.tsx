import { ArrowRight, Building2, Hash, History, Sparkles } from 'lucide-react';
import { EXAMPLE_SEARCHES } from '../../config/searchConfig';

interface EmptyStateProps {
  totalRecords: number;
  onSelectExample: (query: string) => void;
  onBrowseAll: () => void;
}

export function EmptyState({
  totalRecords,
  onSelectExample,
  onBrowseAll,
}: EmptyStateProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-8">
      <div className="max-w-2xl">
        <h2 className="text-base font-semibold text-slate-900">
          Start searching corporate records
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
          Search across <span className="font-medium text-slate-800 tabular-nums">{totalRecords}</span>{' '}
          indexed Indian company profiles. Try any format below to test typo tolerance,
          former-name lookup, CIN matching, and duplicate disambiguation.
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {EXAMPLE_SEARCHES.map((example) => (
          <button
            key={example.query}
            type="button"
            onClick={() => onSelectExample(example.query)}
            className="group flex min-h-14 flex-col items-start justify-between rounded-lg border border-slate-200 bg-slate-50/60 p-3.5 text-left transition-colors hover:border-blue-300 hover:bg-blue-50/50"
          >
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-[11px] font-semibold tracking-wider text-slate-500 uppercase">
                {example.kind}
              </span>
              <ArrowRight
                className="h-3.5 w-3.5 text-slate-400 transition-transform group-hover:translate-x-0.5 group-hover:text-blue-700"
                aria-hidden="true"
              />
            </div>
            <span className="mt-1.5 text-sm font-medium text-slate-900 group-hover:text-blue-900">
              {example.query}
            </span>
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 text-xs text-slate-600 sm:grid-cols-3">
        <div className="flex items-start gap-2.5">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-800">Typo-tolerant ranking</p>
            <p className="mt-0.5">
              Handles misspellings, extra spaces, punctuation, and <span className="font-medium">Pvt Ltd</span> abbreviations.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <History className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-800">Previous-name discovery</p>
            <p className="mt-0.5">
              Surfaces renamed entities even when their former name matches another active firm.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5">
          <Hash className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
          <div>
            <p className="font-semibold text-slate-800">Exact CIN & reg. lookup</p>
            <p className="mt-0.5">
              Matches full 21-character CINs, partial fragments, or 6-digit registration suffixes.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
        <p className="text-xs text-slate-500">
          Prefer to scan the directory? Apply any filter on the left or open the full table.
        </p>
        <button
          type="button"
          onClick={onBrowseAll}
          className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 text-sm font-medium text-slate-800 transition-colors hover:border-slate-400 hover:bg-slate-50"
        >
          <Building2 className="h-4 w-4 text-slate-600" aria-hidden="true" />
          Browse all {totalRecords} companies
        </button>
      </div>
    </div>
  );
}
