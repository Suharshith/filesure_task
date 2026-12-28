import { AlertOctagon, RotateCcw } from 'lucide-react';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to load company dataset',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="mx-auto max-w-xl rounded-xl border border-rose-200 bg-white p-6 text-center shadow-xs sm:p-8"
    >
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-700">
        <AlertOctagon className="h-6 w-6" aria-hidden="true" />
      </div>
      <h2 className="text-base font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#0f2942] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#163a5c]"
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          Retry loading dataset
        </button>
      )}
    </div>
  );
}
