export function Skeleton() {
  return (
    <div
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5"
      role="status"
      aria-label="Loading company dataset"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="h-5 w-48 animate-pulse rounded bg-slate-200" />
        <div className="h-8 w-36 animate-pulse rounded bg-slate-200" />
      </div>
      <div className="divide-y divide-slate-100">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="grid grid-cols-1 gap-3 py-4 sm:grid-cols-12 sm:items-center">
            <div className="space-y-2 sm:col-span-5">
              <div className="h-4 w-4/5 animate-pulse rounded bg-slate-200" />
              <div className="h-3 w-2/5 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="h-4 w-40 animate-pulse rounded bg-slate-200 sm:col-span-3" />
            <div className="h-4 w-24 animate-pulse rounded bg-slate-100 sm:col-span-2" />
            <div className="h-6 w-20 animate-pulse rounded-md bg-slate-200 sm:col-span-2" />
          </div>
        ))}
      </div>
      <span className="sr-only">Loading company records…</span>
    </div>
  );
}
