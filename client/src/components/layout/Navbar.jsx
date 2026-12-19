import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bookmark,
  Film,
  LogOut,
  Menu,
  Search,
  Shield,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { mediaApi } from '../../api/mediaApi';

export function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const searchBoxRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return undefined;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await mediaApi.list({ q: trimmed, limit: 5 });
        setSuggestions(res.items || []);
        setShowDropdown(true);
      } catch {
        setSuggestions([]);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setMobileOpen(false);
    setShowDropdown(false);
    if (trimmed) {
      navigate(`/browse?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/browse');
    }
  };

  const handleLogout = async () => {
    setMobileOpen(false);
    await logout();
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-white' : 'text-zinc-400 hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800/80 bg-[#09090b]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-8">
          <Link to="/" className="flex items-center gap-2.5 focus:outline-none">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-rose-500 to-amber-500 shadow-lg shadow-rose-500/20">
              <Film className="h-5 w-5 text-white" />
            </span>
            <span className="font-display text-xl font-extrabold tracking-tight text-white">
              HDPlay<span className="text-rose-500">4u</span>
            </span>
          </Link>

          <nav className="hidden items-center gap-6 md:flex" aria-label="Primary">
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>
            <NavLink to="/browse" className={navLinkClass}>
              Browse
            </NavLink>
            <NavLink to="/live" className={navLinkClass}>
              Live
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/watchlist" className={navLinkClass}>
                Watchlist
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                Admin
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div ref={searchBoxRef} className="relative hidden sm:block">
            <form onSubmit={handleSearch}>
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
                <input
                  type="search"
                  value={searchQuery}
                  onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search titles, genres..."
                  aria-label="Search catalog"
                  className="w-48 rounded-full border border-zinc-800 bg-zinc-900/90 py-1.5 pl-9 pr-4 text-sm text-zinc-100 placeholder-zinc-500 transition focus:w-64 focus:border-rose-500/60 focus:outline-none lg:w-60 lg:focus:w-72"
                />
              </div>
            </form>

            {showDropdown && suggestions.length > 0 && (
              <div className="absolute right-0 top-11 z-50 w-80 overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950/95 shadow-2xl backdrop-blur-md">
                <div className="divide-y divide-zinc-800/70">
                  {suggestions.map((item) => (
                    <Link
                      key={item._id}
                      to={`/media/${item._id}`}
                      onClick={() => setShowDropdown(false)}
                      className="flex items-center gap-3 p-2.5 transition hover:bg-zinc-900"
                    >
                      <div className="h-12 w-8 shrink-0 overflow-hidden rounded bg-zinc-800">
                        {(item.poster?.url || item.posterUrl) && (
                          <img
                            src={item.poster?.url || item.posterUrl}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{item.title}</p>
                        <p className="text-xs text-zinc-400">
                          {item.year || '—'} • {item.type === 'series' ? 'Series' : 'Movie'}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleSearch}
                  className="w-full border-t border-zinc-800 bg-zinc-900/60 py-2 text-center text-xs font-semibold text-rose-400 hover:bg-zinc-900"
                >
                  See all results for &ldquo;{searchQuery.trim()}&rdquo;
                </button>
              </div>
            )}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            {isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm font-medium text-zinc-200 transition hover:border-zinc-700 hover:bg-zinc-800"
                >
                  <User className="h-4 w-4 text-rose-400" />
                  <span className="max-w-[110px] truncate">{user?.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  title="Sign out"
                  aria-label="Sign out"
                  className="rounded-full border border-zinc-800 p-2 text-zinc-400 transition hover:border-zinc-700 hover:bg-zinc-800 hover:text-white"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-1.5 text-sm font-medium text-zinc-300 transition hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-rose-600 px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-rose-500"
                >
                  Join Free
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="rounded-lg border border-zinc-800 p-2 text-zinc-300 md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-zinc-800 bg-zinc-950 px-4 py-4 md:hidden">
          <form onSubmit={handleSearch} className="mb-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search movies & series..."
                aria-label="Search catalog"
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-4 text-sm text-zinc-100 placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
              />
            </div>
          </form>

          <nav className="flex flex-col gap-2" aria-label="Mobile">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-900"
            >
              Home
            </Link>
            <Link
              to="/browse"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-900"
            >
              Browse Catalog
            </Link>
            <Link
              to="/live"
              onClick={() => setMobileOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-rose-400 hover:bg-zinc-900"
            >
              Live Streams
            </Link>
            {isAuthenticated && (
              <>
                <Link
                  to="/watchlist"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-900"
                >
                  <Bookmark className="h-4 w-4 text-rose-400" />
                  Watchlist
                </Link>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-900"
                >
                  <User className="h-4 w-4 text-rose-400" />
                  Profile ({user?.name})
                </Link>
              </>
            )}
            {isAdmin && (
              <Link
                to="/admin"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-amber-400 hover:bg-zinc-900"
              >
                <Shield className="h-4 w-4" />
                Admin Dashboard
              </Link>
            )}
            {isAuthenticated ? (
              <button
                type="button"
                onClick={handleLogout}
                className="mt-2 flex items-center gap-2 rounded-lg border border-zinc-800 px-3 py-2 text-left text-sm font-medium text-zinc-300 hover:bg-zinc-900"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            ) : (
              <div className="mt-2 flex gap-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg border border-zinc-700 py-2 text-center text-sm font-medium text-zinc-200"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-lg bg-rose-600 py-2 text-center text-sm font-semibold text-white"
                >
                  Join Free
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}
