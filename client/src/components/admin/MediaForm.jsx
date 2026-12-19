import { useState } from 'react';
import { Plus, Search, Sparkles, Trash2, X } from 'lucide-react';
import { mediaApi } from '../../api/mediaApi';
import { getApiErrorMessage } from '../../api/axios';
import { ImageUploader } from './ImageUploader';

const INITIAL_STATE = {
  title: '',
  type: 'movie',
  year: new Date().getFullYear(),
  runtime: '',
  cert: 'UA 13+',
  rating: 0,
  industry: 'Hollywood',
  language: 'English',
  platform: '',
  genresText: '',
  castText: '',
  director: '',
  synopsis: '',
  posterUrl: '',
  backdropUrl: '',
  trailers: [],
  seasons: [],
  isFeatured: false,
  isTrending: false,
  isLatest: false,
  isHDCam: false,
  published: true,
};

function toFormState(media) {
  if (!media) return INITIAL_STATE;
  return {
    title: media.title || '',
    type: media.type || 'movie',
    year: media.year || new Date().getFullYear(),
    runtime: media.runtime || '',
    cert: media.cert || 'UA 13+',
    rating: media.rating ?? 0,
    industry: media.industry || 'Hollywood',
    language: media.language || 'English',
    platform: media.platform || '',
    genresText: (media.genres || []).join(', '),
    castText: (media.cast || []).join(', '),
    director: media.director || '',
    synopsis: media.synopsis || '',
    posterUrl: media.poster?.url || media.posterUrl || '',
    backdropUrl: media.backdrop?.url || media.backdropUrl || '',
    trailers: (media.trailers || []).map((t) => ({
      label: t.label || 'Official Trailer',
      provider: t.provider || 'youtube',
      videoUrl: t.videoUrl || '',
      duration: t.duration || '',
    })),
    seasons: (media.seasons || []).map((s) => ({
      seasonNumber: s.seasonNumber || 1,
      title: s.title || '',
      episodes: (s.episodes || []).map((ep) => ({
        episodeNumber: ep.episodeNumber || 1,
        title: ep.title || '',
        duration: ep.duration || '',
        synopsis: ep.synopsis || '',
        provider: ep.provider || 'youtube',
        videoUrl: ep.videoUrl || '',
      })),
    })),
    isFeatured: Boolean(media.isFeatured),
    isTrending: Boolean(media.isTrending),
    isLatest: Boolean(media.isLatest),
    isHDCam: Boolean(media.isHDCam),
    published: media.published !== false,
  };
}

export function MediaForm({ initialMedia = null, saving = false, error = '', onSubmit, onClose }) {
  const [form, setForm] = useState(() => toFormState(initialMedia));
  const [tmdbQuery, setTmdbQuery] = useState('');
  const [tmdbResults, setTmdbResults] = useState([]);
  const [tmdbLoading, setTmdbLoading] = useState(false);
  const [tmdbError, setTmdbError] = useState('');

  const setField = (key, value) => setForm((prev) => ({ ...prev, [key]: value }));

  const handleTmdbSearch = async () => {
    if (!tmdbQuery.trim()) return;
    setTmdbLoading(true);
    setTmdbError('');
    try {
      const res = await mediaApi.tmdbSearch(tmdbQuery.trim(), form.type);
      setTmdbResults(res.items || []);
      if (!(res.items || []).length) setTmdbError('No TMDB results found.');
    } catch (err) {
      setTmdbError(getApiErrorMessage(err, 'TMDB lookup unavailable.'));
      setTmdbResults([]);
    } finally {
      setTmdbLoading(false);
    }
  };

  const applyTmdbItem = (item) => {
    setForm((prev) => ({
      ...prev,
      title: item.title || prev.title,
      year: item.year || prev.year,
      synopsis: item.synopsis || prev.synopsis,
      rating: item.rating ?? prev.rating,
      posterUrl: item.posterUrl || prev.posterUrl,
      backdropUrl: item.backdropUrl || prev.backdropUrl,
    }));
    setTmdbResults([]);
  };

  const addTrailer = () => {
    setField('trailers', [
      ...form.trailers,
      { label: 'Official Trailer', provider: 'youtube', videoUrl: '', duration: '', isLive: false },
    ]);
  };

  const updateTrailer = (idx, key, val) => {
    const next = form.trailers.map((t, i) => (i === idx ? { ...t, [key]: val } : t));
    setField('trailers', next);
  };

  const removeTrailer = (idx) => {
    setField(
      'trailers',
      form.trailers.filter((_, i) => i !== idx)
    );
  };

  const addSeason = () => {
    const nextNum = form.seasons.length + 1;
    setField('seasons', [
      ...form.seasons,
      { seasonNumber: nextNum, title: `Season ${nextNum}`, episodes: [] },
    ]);
  };

  const removeSeason = (sIdx) => {
    setField(
      'seasons',
      form.seasons.filter((_, i) => i !== sIdx)
    );
  };

  const addEpisode = (sIdx) => {
    const next = form.seasons.map((s, idx) => {
      if (idx !== sIdx) return s;
      const nextEpNum = (s.episodes?.length || 0) + 1;
      return {
        ...s,
        episodes: [
          ...(s.episodes || []),
          {
            episodeNumber: nextEpNum,
            title: `Episode ${nextEpNum}`,
            duration: '',
            synopsis: '',
            provider: 'youtube',
            videoUrl: '',
          },
        ],
      };
    });
    setField('seasons', next);
  };

  const updateEpisode = (sIdx, eIdx, key, val) => {
    const next = form.seasons.map((s, idx) => {
      if (idx !== sIdx) return s;
      return {
        ...s,
        episodes: s.episodes.map((ep, j) => (j === eIdx ? { ...ep, [key]: val } : ep)),
      };
    });
    setField('seasons', next);
  };

  const removeEpisode = (sIdx, eIdx) => {
    const next = form.seasons.map((s, idx) => {
      if (idx !== sIdx) return s;
      return { ...s, episodes: s.episodes.filter((_, j) => j !== eIdx) };
    });
    setField('seasons', next);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const payload = {
      title: form.title.trim(),
      type: form.type,
      year: form.year ? Number(form.year) : undefined,
      runtime: form.runtime.trim(),
      cert: form.cert,
      rating: Number(form.rating) || 0,
      industry: form.industry,
      language: form.language.trim(),
      platform: form.platform.trim(),
      genres: form.genresText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      cast: form.castText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      director: form.director.trim(),
      synopsis: form.synopsis.trim(),
      posterUrl: form.posterUrl.trim(),
      backdropUrl: form.backdropUrl.trim(),
      trailers: form.trailers.filter((t) => t.videoUrl.trim()),
      seasons: form.type === 'series' ? form.seasons : [],
      isFeatured: form.isFeatured,
      isTrending: form.isTrending,
      isLatest: form.isLatest,
      isHDCam: form.isHDCam,
      published: form.published,
    };
    onSubmit(payload);
  };

  const inputClass =
    'w-full rounded-xl border border-zinc-700/80 bg-zinc-950 px-3 py-2 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-900 p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between border-b border-zinc-800 pb-4">
          <h2 className="font-display text-xl font-bold text-white">
            {initialMedia ? 'Edit Media' : 'Add New Media'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* TMDB Auto-Fill */}
        <div className="mb-5 space-y-2 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3.5">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
            <Sparkles className="h-3.5 w-3.5" />
            <span>TMDB Metadata Auto-Fill (Optional)</span>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={tmdbQuery}
              onChange={(e) => setTmdbQuery(e.target.value)}
              placeholder={`Search TMDB for a ${form.type}...`}
              className={inputClass}
            />
            <button
              type="button"
              onClick={handleTmdbSearch}
              disabled={tmdbLoading}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-800 px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
            >
              <Search className="h-3.5 w-3.5" />
              {tmdbLoading ? 'Searching...' : 'Fetch'}
            </button>
          </div>
          {tmdbError && <p className="text-xs text-amber-400">{tmdbError}</p>}
          {tmdbResults.length > 0 && (
            <div className="grid gap-2 pt-1 sm:grid-cols-2">
              {tmdbResults.map((item) => (
                <button
                  key={item.tmdbId}
                  type="button"
                  onClick={() => applyTmdbItem(item)}
                  className="flex items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900 p-2 text-left hover:border-rose-500"
                >
                  {item.posterUrl && (
                    <img src={item.posterUrl} alt="" className="h-12 w-8 rounded object-cover" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-white">{item.title}</p>
                    <p className="text-[11px] text-zinc-400">{item.year || '—'}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/30 px-4 py-3 text-sm text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-300">Title *</label>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setField('title', e.target.value)}
                placeholder="Movie or Series Title"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Type *</label>
              <select
                value={form.type}
                onChange={(e) => setField('type', e.target.value)}
                className={inputClass}
              >
                <option value="movie">Movie</option>
                <option value="series">Web Series</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Industry</label>
              <select
                value={form.industry}
                onChange={(e) => setField('industry', e.target.value)}
                className={inputClass}
              >
                {['Hollywood', 'Bollywood', 'South', 'Korean', 'Other'].map((ind) => (
                  <option key={ind} value={ind}>
                    {ind}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Release Year</label>
              <input
                type="number"
                min="1888"
                max="2200"
                value={form.year}
                onChange={(e) => setField('year', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Runtime</label>
              <input
                type="text"
                value={form.runtime}
                onChange={(e) => setField('runtime', e.target.value)}
                placeholder="e.g. 2h 15m or 2 Seasons"
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Language</label>
              <input
                type="text"
                value={form.language}
                onChange={(e) => setField('language', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Platform</label>
              <input
                type="text"
                value={form.platform}
                onChange={(e) => setField('platform', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Certificate</label>
              <select
                value={form.cert}
                onChange={(e) => setField('cert', e.target.value)}
                className={inputClass}
              >
                {['U', 'UA 7+', 'UA 13+', 'UA 16+', 'A', 'NC16', 'Other'].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Rating (0–10)</label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="10"
                value={form.rating}
                onChange={(e) => setField('rating', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Genres (comma-separated)
              </label>
              <input
                type="text"
                value={form.genresText}
                onChange={(e) => setField('genresText', e.target.value)}
                className={inputClass}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-zinc-300">Director</label>
              <input
                type="text"
                value={form.director}
                onChange={(e) => setField('director', e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-300">
                Cast (comma-separated)
              </label>
              <input
                type="text"
                value={form.castText}
                onChange={(e) => setField('castText', e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-zinc-300">Synopsis</label>
              <textarea
                rows={3}
                value={form.synopsis}
                onChange={(e) => setField('synopsis', e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2">
              <ImageUploader
                label="Poster Image"
                kind="poster"
                value={form.posterUrl}
                onChange={(url) => setField('posterUrl', url)}
              />
            </div>

            <div className="sm:col-span-2">
              <ImageUploader
                label="Backdrop Image"
                kind="backdrop"
                value={form.backdropUrl}
                onChange={(url) => setField('backdropUrl', url)}
              />
            </div>
          </div>

          {/* Multiple Trailers Manager */}
          <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                Trailers &amp; Demo Clips ({form.trailers.length})
              </span>
              <button
                type="button"
                onClick={addTrailer}
                className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
              >
                <Plus className="h-3.5 w-3.5" /> Add Trailer
              </button>
            </div>
            {form.trailers.map((t, idx) => (
              <div key={idx} className="grid gap-2 rounded-lg border border-zinc-800 p-2.5 sm:grid-cols-[1fr_140px_1.5fr_auto_auto]">
                <input
                  type="text"
                  value={t.label}
                  onChange={(e) => updateTrailer(idx, 'label', e.target.value)}
                  placeholder="Label (e.g. Live Stream)"
                  className={inputClass}
                />
                <select
                  value={t.provider}
                  onChange={(e) => updateTrailer(idx, 'provider', e.target.value)}
                  className={inputClass}
                >
                  <option value="youtube">YouTube</option>
                  <option value="direct">Direct MP4</option>
                  <option value="hls">HLS (.m3u8)</option>
                </select>
                <input
                  type="text"
                  value={t.videoUrl}
                  onChange={(e) => updateTrailer(idx, 'videoUrl', e.target.value)}
                  placeholder="URL, .m3u8, or YouTube ID"
                  className={inputClass}
                />
                <label className="inline-flex items-center gap-1.5 px-1 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={Boolean(t.isLive)}
                    onChange={(e) => updateTrailer(idx, 'isLive', e.target.checked)}
                  />
                  Live
                </label>
                <button
                  type="button"
                  onClick={() => removeTrailer(idx)}
                  aria-label="Remove trailer"
                  className="rounded-lg p-2 text-zinc-400 hover:bg-zinc-800 hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Seasons & Episodes Editor (Series only) */}
          {form.type === 'series' && (
            <div className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-zinc-300">
                  Seasons &amp; Episodes ({form.seasons.length})
                </span>
                <button
                  type="button"
                  onClick={addSeason}
                  className="inline-flex items-center gap-1 rounded-lg bg-zinc-800 px-2.5 py-1 text-xs font-semibold text-zinc-200 hover:bg-zinc-700"
                >
                  <Plus className="h-3.5 w-3.5" /> Add Season
                </button>
              </div>
              {form.seasons.map((season, sIdx) => (
                <div key={sIdx} className="space-y-2 rounded-lg border border-zinc-800 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-rose-400">
                      Season {season.seasonNumber}
                    </span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => addEpisode(sIdx)}
                        className="rounded bg-zinc-800 px-2 py-1 text-[11px] font-medium text-zinc-200 hover:bg-zinc-700"
                      >
                        + Episode
                      </button>
                      <button
                        type="button"
                        onClick={() => removeSeason(sIdx)}
                        className="rounded p-1 text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  {(season.episodes || []).map((ep, eIdx) => (
                    <div key={eIdx} className="grid gap-2 sm:grid-cols-[70px_1fr_110px_1fr_auto]">
                      <input
                        type="number"
                        min="1"
                        value={ep.episodeNumber}
                        onChange={(e) => updateEpisode(sIdx, eIdx, 'episodeNumber', Number(e.target.value))}
                        className={inputClass}
                      />
                      <input
                        type="text"
                        value={ep.title}
                        onChange={(e) => updateEpisode(sIdx, eIdx, 'title', e.target.value)}
                        placeholder="Episode title"
                        className={inputClass}
                      />
                      <select
                        value={ep.provider}
                        onChange={(e) => updateEpisode(sIdx, eIdx, 'provider', e.target.value)}
                        className={inputClass}
                      >
                        <option value="youtube">YouTube</option>
                        <option value="direct">Direct MP4</option>
                        <option value="hls">HLS (.m3u8)</option>
                      </select>
                      <input
                        type="text"
                        value={ep.videoUrl}
                        onChange={(e) => updateEpisode(sIdx, eIdx, 'videoUrl', e.target.value)}
                        placeholder="Video URL (optional)"
                        className={inputClass}
                      />
                      <button
                        type="button"
                        onClick={() => removeEpisode(sIdx, eIdx)}
                        className="rounded p-2 text-zinc-500 hover:text-rose-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-4 rounded-xl border border-zinc-800 bg-zinc-950/60 p-3 text-sm">
            {[
              { key: 'isFeatured', label: 'Featured' },
              { key: 'isTrending', label: 'Trending' },
              { key: 'isLatest', label: 'Latest' },
              { key: 'isHDCam', label: 'HD Badge' },
              { key: 'published', label: 'Published' },
            ].map((flag) => (
              <label key={flag.key} className="inline-flex cursor-pointer items-center gap-2">
                <input
                  type="checkbox"
                  checked={form[flag.key]}
                  onChange={(e) => setField(flag.key, e.target.checked)}
                  className="h-4 w-4 rounded border-zinc-700 bg-zinc-900 text-rose-600 focus:ring-rose-500"
                />
                <span className="text-zinc-300">{flag.label}</span>
              </label>
            ))}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="rounded-xl border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-medium text-zinc-200 hover:bg-zinc-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
            >
              {saving ? 'Saving...' : initialMedia ? 'Update Media' : 'Create Media'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
