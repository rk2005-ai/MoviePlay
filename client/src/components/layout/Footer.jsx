import { Film } from 'lucide-react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="mt-16 border-t border-zinc-800/80 bg-zinc-950/80 py-10">
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:flex-row sm:items-center sm:px-6 lg:px-8">
        <div>
          <Link to="/" className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-rose-500 to-amber-500">
              <Film className="h-4 w-4 text-white" />
            </span>
            <span className="font-display text-lg font-bold text-white">
              HDPlay<span className="text-rose-500">4u</span>
            </span>
          </Link>
          <p className="mt-2 max-w-md text-xs text-zinc-500">
            Legal movie &amp; web-series discovery catalog featuring official YouTube trailers and
            authorized open-source demo playback.
          </p>
        </div>

        <div className="flex flex-wrap gap-6 text-xs text-zinc-400">
          <Link to="/browse" className="hover:text-white">
            Browse Catalog
          </Link>
          <Link to="/browse?type=movie" className="hover:text-white">
            Movies
          </Link>
          <Link to="/browse?type=series" className="hover:text-white">
            Web Series
          </Link>
          <Link to="/watchlist" className="hover:text-white">
            Watchlist
          </Link>
        </div>
      </div>
    </footer>
  );
}
