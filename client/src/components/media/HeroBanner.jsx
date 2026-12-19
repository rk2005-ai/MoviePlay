import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, ChevronLeft, ChevronRight, Info, Play, Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function HeroBanner({ items = [] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const { isAuthenticated, isInWatchlist, addToWatchlist, removeFromWatchlist } = useAuth();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (items.length <= 1) return undefined;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % items.length);
    }, 7000);
    return () => clearInterval(timer);
  }, [items.length]);

  if (!items.length) return null;

  const current = items[activeIndex] || items[0];
  const backdrop = current.backdrop?.url || current.backdropUrl || current.poster?.url || current.posterUrl;
  const inWatchlist = isInWatchlist(current._id);

  const handleWatchlist = async () => {
    if (!isAuthenticated || busy) return;
    setBusy(true);
    try {
      if (inWatchlist) {
        await removeFromWatchlist(current._id);
      } else {
        await addToWatchlist(current._id);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      className="relative overflow-hidden rounded-2xl border border-zinc-800/80 bg-zinc-950"
      aria-label="Featured releases"
    >
      <div className="relative h-[56vh] min-h-[420px] max-h-[580px] w-full">
        {backdrop ? (
          <img
            src={backdrop}
            alt={current.title}
            className="h-full w-full object-cover object-center opacity-70 transition-opacity duration-500"
          />
        ) : (
          <div className="h-full w-full bg-gradient-to-br from-zinc-900 via-zinc-950 to-black" />
        )}

        <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/55 to-transparent" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#09090b] via-[#09090b]/60 to-transparent" />

        <div className="absolute bottom-8 left-6 right-6 max-w-2xl sm:bottom-12 sm:left-12">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-medium">
            <span className="rounded-full bg-rose-600/90 px-3 py-1 text-white">Featured</span>
            {current.type && (
              <span className="rounded-full border border-white/15 bg-black/50 px-3 py-1 uppercase text-zinc-200">
                {current.type}
              </span>
            )}
            {current.year && <span className="text-zinc-300">{current.year}</span>}
            {current.runtime && <span className="text-zinc-300">• {current.runtime}</span>}
            {current.rating > 0 && (
              <span className="inline-flex items-center gap-1 text-amber-400">
                • <Star className="h-3.5 w-3.5 fill-amber-400" /> {current.rating.toFixed(1)}
              </span>
            )}
          </div>

          <h1 className="font-display text-3xl font-extrabold tracking-tight text-white sm:text-5xl">
            {current.title}
          </h1>

          {current.synopsis && (
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
              {current.synopsis}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/media/${current._id}`}
              className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white shadow-lg shadow-rose-600/25 transition hover:bg-rose-500"
            >
              <Play className="h-4 w-4 fill-white" />
              Watch Trailer
            </Link>
            <Link
              to={`/media/${current._id}`}
              className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-5 py-2.5 text-sm font-semibold text-zinc-100 backdrop-blur-sm transition hover:bg-zinc-800"
            >
              <Info className="h-4 w-4" />
              Details
            </Link>
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleWatchlist}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900/80 px-4 py-2.5 text-sm font-semibold text-zinc-100 backdrop-blur-sm transition hover:bg-zinc-800"
              >
                {inWatchlist ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-400" />
                    In Watchlist
                  </>
                ) : (
                  <>
                    <Bookmark className="h-4 w-4" />
                    Watchlist
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        {items.length > 1 && (
          <div className="absolute bottom-6 right-6 hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev - 1 + items.length) % items.length)}
              aria-label="Previous featured title"
              className="rounded-full border border-zinc-700 bg-black/60 p-2 text-zinc-200 backdrop-blur-sm hover:bg-zinc-800"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % items.length)}
              aria-label="Next featured title"
              className="rounded-full border border-zinc-700 bg-black/60 p-2 text-zinc-200 backdrop-blur-sm hover:bg-zinc-800"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
