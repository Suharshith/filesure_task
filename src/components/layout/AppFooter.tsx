export function AppFooter({ totalRecords }: { totalRecords: number }) {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-[#0f2942]">FileSure</span>
          <span aria-hidden="true">·</span>
          <span>
            Client-side search index ({totalRecords} corporate records loaded from static CSV)
          </span>
        </div>
        <p className="text-slate-500">
          Disclaimer: This application uses a fictional sample dataset created for demonstration purposes.
        </p>
      </div>
    </footer>
  );
}
