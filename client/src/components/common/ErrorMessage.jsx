import { AlertTriangle } from 'lucide-react';

export function ErrorMessage({ message = 'Unable to load data.', onRetry = null }) {
  return (
    <div
      className="flex flex-col items-center justify-between gap-4 rounded-xl border border-rose-500/30 bg-rose-950/20 p-4 text-sm text-rose-200 sm:flex-row"
      role="alert"
    >
      <div className="flex items-center gap-3">
        <AlertTriangle className="h-5 w-5 shrink-0 text-rose-400" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="shrink-0 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-500 focus:outline-none focus:ring-2 focus:ring-rose-400"
        >
          Try Again
        </button>
      )}
    </div>
  );
}
