import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { PosterCard } from './PosterCard';

export function MediaRow({ title, items = [], viewAllTo = null }) {
  const rowRef = useRef(null);

  if (!items.length) return null;

  const scrollByAmount = (dir) => {
    if (!rowRef.current) return;
    const amount = rowRef.current.clientWidth * 0.75;
    rowRef.current.scrollBy({ left: dir * amount, behavior: 'smooth' });
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl font-bold text-white sm:text-2xl">{title}</h2>
        <div className="flex items-center gap-2">
          {viewAllTo && (
            <Link
              to={viewAllTo}
              className="mr-2 text-xs font-semibold text-rose-400 hover:text-rose-300 sm:text-sm"
            >
              Explore all
            </Link>
          )}
          <button
            type="button"
            onClick={() => scrollByAmount(-1)}
            aria-label={`Scroll ${title} left`}
            className="hidden rounded-full border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-zinc-800 sm:inline-flex"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount(1)}
            aria-label={`Scroll ${title} right`}
            className="hidden rounded-full border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:bg-zinc-800 sm:inline-flex"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div
        ref={rowRef}
        className="no-scrollbar flex gap-4 overflow-x-auto pb-2"
      >
        {items.map((item) => (
          <div key={item._id} className="w-40 shrink-0 sm:w-44 md:w-48">
            <PosterCard media={item} />
          </div>
        ))}
      </div>
    </section>
  );
}
