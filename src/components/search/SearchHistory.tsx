import { Clock, X } from 'lucide-react';

interface SearchHistoryProps {
  history: readonly string[];
  onSelect: (query: string) => void;
  onClear: () => void;
}

export function SearchHistory({ history, onSelect, onClear }: SearchHistoryProps) {
  if (history.length === 0) return null;

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Recent searches">
      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
        Recent:
      </span>
      {history.map((item) => (
        <button
          key={item}
          type="button"
          onClick={() => onSelect(item)}
          className="inline-flex min-h-8 max-w-full items-center truncate rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50 hover:text-blue-900"
        >
          {item}
        </button>
      ))}
      <button
        type="button"
        onClick={onClear}
        className="inline-flex min-h-8 items-center gap-1 rounded-md px-2 py-1 text-xs text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700"
        aria-label="Clear recent search history"
      >
        <X className="h-3 w-3" aria-hidden="true" />
        Clear
      </button>
    </div>
  );
}
