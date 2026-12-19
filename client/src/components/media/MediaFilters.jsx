import { RotateCcw, Search } from 'lucide-react';

const INDUSTRIES = ['Hollywood', 'Bollywood', 'South', 'Korean', 'Other'];
const LANGUAGES = ['English', 'Hindi', 'Korean', 'Tamil', 'Telugu', 'Japanese'];
const GENRES = ['Action', 'Sci-Fi', 'Drama', 'Comedy', 'Thriller', 'Animation', 'Horror', 'Crime'];
const PLATFORMS = ['Netflix', 'Prime', 'Blender Open', 'Hotstar', 'YouTube'];

export function MediaFilters({ filters, onChange, onReset }) {
  const selectClass =
    'rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-sm text-zinc-200 focus:border-rose-500 focus:outline-none';

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl border border-zinc-800 bg-zinc-950 p-1">
          {[
            { value: '', label: 'All' },
            { value: 'movie', label: 'Movies' },
            { value: 'series', label: 'Web Series' },
          ].map((tab) => (
            <button
              key={tab.value || 'all'}
              type="button"
              onClick={() => onChange('type', tab.value)}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                filters.type === tab.value
                  ? 'bg-rose-600 text-white'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 sm:max-w-xs">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <input
            type="search"
            value={filters.q}
            onChange={(e) => onChange('q', e.target.value)}
            placeholder="Search title, cast, genre..."
            aria-label="Search catalog"
            className="w-full rounded-xl border border-zinc-800 bg-zinc-950 py-2 pl-9 pr-3 text-sm text-zinc-100 placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <select
          aria-label="Filter by industry"
          value={filters.industry}
          onChange={(e) => onChange('industry', e.target.value)}
          className={selectClass}
        >
          <option value="">All Industries</option>
          {INDUSTRIES.map((ind) => (
            <option key={ind} value={ind}>
              {ind}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by language"
          value={filters.language}
          onChange={(e) => onChange('language', e.target.value)}
          className={selectClass}
        >
          <option value="">All Languages</option>
          {LANGUAGES.map((lang) => (
            <option key={lang} value={lang}>
              {lang}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by genre"
          value={filters.genre}
          onChange={(e) => onChange('genre', e.target.value)}
          className={selectClass}
        >
          <option value="">All Genres</option>
          {GENRES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by platform"
          value={filters.platform}
          onChange={(e) => onChange('platform', e.target.value)}
          className={selectClass}
        >
          <option value="">All Platforms</option>
          {PLATFORMS.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <select
          aria-label="Sort results"
          value={filters.sort}
          onChange={(e) => onChange('sort', e.target.value)}
          className={selectClass}
        >
          <option value="latest">Sort: Latest</option>
          <option value="rating">Sort: Top Rated</option>
          <option value="year">Sort: Release Year</option>
          <option value="title">Sort: Title (A–Z)</option>
        </select>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-zinc-700 bg-zinc-800/80 px-3 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-700"
        >
          <RotateCcw className="h-4 w-4" />
          Clear
        </button>
      </div>
    </div>
  );
}
