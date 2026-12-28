import { Database } from 'lucide-react';

interface AppHeaderProps {
  totalRecords: number;
  isLoading: boolean;
}

export function AppHeader({ totalRecords, isLoading }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="flex items-center gap-2.5 text-[#0f2942] no-underline"
          aria-label="FileSure Company Search Home"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#0f2942] text-sm font-bold text-white shadow-xs">
            FS
          </span>
          <span className="flex items-baseline gap-2">
            <span className="text-lg font-semibold tracking-tight text-[#0f2942]">
              FileSure
            </span>
            <span className="hidden text-xs font-medium text-slate-500 sm:inline">
              Company Intelligence
            </span>
          </span>
        </a>

        <nav aria-label="Primary" className="flex items-center gap-4">
          <span
            aria-current="page"
            className="hidden border-b-2 border-blue-700 py-1 text-sm font-medium text-[#0f2942] sm:inline"
          >
            Company Search
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 tabular-nums">
            <Database className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
            {isLoading ? 'Indexing…' : `${totalRecords} records`}
          </span>
        </nav>
      </div>
    </header>
  );
}
