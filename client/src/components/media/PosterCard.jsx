import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, Film, Star } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function PosterCard({ media, progressPercent = null }) {
  const { isAuthenticated, isInWatchlist, addToWatchlist, removeFromWatchlist } = useAuth();
  const [imgError, setImgError] = useState(false);
  const [busy, setBusy] = useState(false);

  const posterSrc = media.poster?.url || media.posterUrl;
  const inWatchlist = isInWatchlist(media._id);

  const handleToggleWatchlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated || busy) return;
    setBusy(true);
    try {
      if (inWatchlist) {
        await removeFromWatchlist(media._id);
      } else {
        await addToWatchlist(media._id);
      }
    } catch {
      // Silently ignore so card interaction never crashes
    } finally {
      setBusy(false);
    }
  };

  return (
    <Link
      to={`/media/${media._id}`}
      className="group relative flex flex-col overflow-hidden rounded-xl bg-zinc-900/50 ring-1 ring-zinc-800/80 transition duration-200 hover:-translate-y-1 hover:ring-rose-500/50 focus:outline-none focus:ring-2 focus:ring-rose-500"
    >
      <div className="relative aspect-[2/3] w-full overflow-hidden bg-zinc-900">
        {posterSrc && !imgError ? (
          <img
            src={posterSrc}
            alt={media.title}
            loading="lazy"
            onError={() => setImgError(true)}
            className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-zinc-800 to-zinc-950 p-4 text-center">
            <Film className="mb-2 h-8 w-8 text-zinc-600" />
            <span className="line-clamp-2 text-xs font-medium text-zinc-400">{media.title}</span>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20 opacity-80" />

        <div className="absolute left-2 top-2 flex items-center gap-1.5">
          <span className="rounded-md bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-200 backdrop-blur-sm">
            {media.type === 'series' ? 'Series' : 'Movie'}
          </span>
          {media.isHDCam && (
            <span className="rounded-md bg-amber-500/90 px-1.5 py-0.5 text-[10px] font-bold text-black">
              HD
            </span>
          )}
        </div>

        {media.rating > 0 && (
          <div className="absolute right-2 top-2 flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-0.5 text-xs font-semibold text-amber-400 backdrop-blur-sm">
            <Star className="h-3 w-3 fill-amber-400" />
            <span>{media.rating.toFixed(1)}</span>
          </div>
        )}

        {isAuthenticated && (
          <button
            type="button"
            onClick={handleToggleWatchlist}
            disabled={busy}
            title={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            aria-label={inWatchlist ? 'Remove from watchlist' : 'Add to watchlist'}
            className={`absolute bottom-2.5 right-2.5 flex h-8 w-8 items-center justify-center rounded-full border transition ${
              inWatchlist
                ? 'border-rose-500 bg-rose-600 text-white'
                : 'border-white/20 bg-black/70 text-zinc-200 opacity-0 group-hover:opacity-100 focus:opacity-100'
            }`}
          >
            {inWatchlist ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        )}

        {typeof progressPercent === 'number' && progressPercent > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-zinc-800">
            <div
              className="h-full bg-rose-500 transition-all"
              style={{ width: `${Math.min(100, Math.max(2, progressPercent))}%` }}
            />
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col justify-between p-3">
        <h3 className="line-clamp-1 text-sm font-semibold text-zinc-100 group-hover:text-rose-400">
          {media.title}
        </h3>
        <div className="mt-1 flex items-center justify-between text-xs text-zinc-400">
          <span>{media.year || '—'}</span>
          <span className="truncate pl-2">{media.language || media.industry || ''}</span>
        </div>
      </div>
    </Link>
  );
}
