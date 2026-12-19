import { Loader2 } from 'lucide-react';

export function Loader({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-zinc-400 ${
        fullScreen ? 'min-h-[60vh]' : 'py-12'
      }`}
      role="status"
      aria-live="polite"
    >
      <Loader2 className="h-8 w-8 animate-spin text-rose-500" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
