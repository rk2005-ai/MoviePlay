import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Clock,
  Film,
  Globe,
  Play,
  Star,
  Tv,
} from 'lucide-react';
import { mediaApi } from '../api/mediaApi';
import { userApi } from '../api/userApi';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { VideoPlayer } from '../components/media/VideoPlayer';
import { LiveChat } from '../components/media/LiveChat';
import { MediaRow } from '../components/media/MediaRow';
import { ReviewSection } from '../components/media/ReviewSection';
import { Loader } from '../components/common/Loader';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { formatDurationSeconds } from '../utils/video';

export default function MediaDetails() {
  const { id } = useParams();
  const { isAuthenticated, isInWatchlist, addToWatchlist, removeFromWatchlist } = useAuth();

  const [media, setMedia] = useState(null);
  const [related, setRelated] = useState([]);
  const [activeTrailerIndex, setActiveTrailerIndex] = useState(0);
  const [selectedSeasonIdx, setSelectedSeasonIdx] = useState(0);
  const [selectedEpisodeIdx, setSelectedEpisodeIdx] = useState(null);
  const [historyEntries, setHistoryEntries] = useState([]);
  const [customLists, setCustomLists] = useState([]);
  const [savedProgress, setSavedProgress] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [posterError, setPosterError] = useState(false);
  const [watchlistBusy, setWatchlistBusy] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    setPosterError(false);
    setActiveTrailerIndex(0);
    setSelectedSeasonIdx(0);
    setSelectedEpisodeIdx(null);
    try {
      const data = await mediaApi.getById(id);
      setMedia(data.item);
      setRelated(data.related || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load media details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  useEffect(() => {
    if (!isAuthenticated || !id) {
      setHistoryEntries([]);
      setCustomLists([]);
      setSavedProgress(0);
      return;
    }
    userApi
      .getHistory()
      .then((res) => {
        const entries = (res.items || []).filter((entry) => entry.mediaId?._id === id);
        setHistoryEntries(entries);
      })
      .catch(() => {
        setHistoryEntries([]);
      });
    userApi
      .getLists()
      .then((res) => setCustomLists(res.items || []))
      .catch(() => setCustomLists([]));
  }, [isAuthenticated, id]);

  const currentEpisodeNumber =
    selectedEpisodeIdx !== null && media?.seasons?.[selectedSeasonIdx]?.episodes?.[selectedEpisodeIdx]
      ? (selectedSeasonIdx + 1) * 100 +
        media.seasons[selectedSeasonIdx].episodes[selectedEpisodeIdx].episodeNumber
      : 0;

  useEffect(() => {
    const found = historyEntries.find((e) => e.episodeIndex === currentEpisodeNumber);
    if (found && !found.completed) {
      setSavedProgress(found.progressSeconds || 0);
    } else {
      setSavedProgress(0);
    }
  }, [historyEntries, currentEpisodeNumber]);

  const handleToggleWatchlist = async () => {
    if (!isAuthenticated || !media || watchlistBusy) return;
    setWatchlistBusy(true);
    try {
      if (isInWatchlist(media._id)) {
        await removeFromWatchlist(media._id);
      } else {
        await addToWatchlist(media._id);
      }
    } finally {
      setWatchlistBusy(false);
    }
  };

  const handleProgressSave = async (progressSeconds, durationSeconds) => {
    if (!isAuthenticated || !media) return;
    try {
      await userApi.saveProgress({
        mediaId: media._id,
        episodeIndex: currentEpisodeNumber,
        progressSeconds,
        durationSeconds,
      });
    } catch {
      // Never interrupt playback if progress save fails
    }
  };

  const handleToggleCustomList = async (listId) => {
    if (!listId || !media) return;
    try {
      const res = await userApi.toggleListItem(listId, media._id);
      setCustomLists((prev) =>
        prev.map((l) => (l._id === listId ? { ...l, mediaIds: res.item.mediaIds } : l))
      );
    } catch {
      // ignore
    }
  };

  if (loading) return <Loader fullScreen label="Loading title details..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadDetails} />;
  if (!media) return null;

  const backdropSrc = media.backdrop?.url || media.backdropUrl;
  const posterSrc = media.poster?.url || media.posterUrl;
  const trailers = media.trailers || [];
  const seasons = media.seasons || [];
  const selectedEpisode =
    selectedEpisodeIdx !== null
      ? seasons[selectedSeasonIdx]?.episodes?.[selectedEpisodeIdx]
      : null;
  const activeTrailer =
    selectedEpisode && selectedEpisode.videoUrl
      ? {
          label: `S${seasons[selectedSeasonIdx].seasonNumber} E${selectedEpisode.episodeNumber}: ${selectedEpisode.title}`,
          provider: selectedEpisode.provider || 'youtube',
          videoUrl: selectedEpisode.videoUrl,
        }
      : trailers[activeTrailerIndex] || null;
  const inWatchlist = isInWatchlist(media._id);

  return (
    <div className="space-y-10">
      <Link
        to="/browse"
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to catalog
      </Link>

      {/* Hero / Info Card */}
      <div className="relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950">
        {backdropSrc && (
          <div className="absolute inset-0">
            <img
              src={backdropSrc}
              alt=""
              className="h-full w-full object-cover opacity-25 blur-sm"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#09090b] via-[#09090b]/80 to-[#09090b]/60" />
          </div>
        )}

        <div className="relative grid gap-8 p-6 sm:p-8 lg:grid-cols-[240px_1fr]">
          <div className="mx-auto w-48 shrink-0 overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900 shadow-2xl sm:w-56 lg:w-full">
            {posterSrc && !posterError ? (
              <img
                src={posterSrc}
                alt={media.title}
                onError={() => setPosterError(true)}
                className="aspect-[2/3] h-full w-full object-cover"
              />
            ) : (
              <div className="flex aspect-[2/3] w-full flex-col items-center justify-center bg-zinc-900 p-4 text-center">
                <Film className="mb-2 h-10 w-10 text-zinc-600" />
                <span className="text-xs text-zinc-400">{media.title}</span>
              </div>
            )}
          </div>

          <div className="flex flex-col justify-center space-y-5">
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
              <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/20 px-3 py-1 text-rose-400 ring-1 ring-rose-500/30">
                {media.type === 'series' ? <Tv className="h-3.5 w-3.5" /> : <Film className="h-3.5 w-3.5" />}
                {media.type === 'series' ? 'Web Series' : 'Movie'}
              </span>
              {media.cert && (
                <span className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                  {media.cert}
                </span>
              )}
              {media.industry && (
                <span className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                  {media.industry}
                </span>
              )}
              {media.platform && (
                <span className="rounded-md border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-zinc-300">
                  {media.platform}
                </span>
              )}
            </div>

            <h1 className="font-display text-3xl font-extrabold text-white sm:text-4xl">
              {media.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-sm text-zinc-300">
              {media.year && <span>{media.year}</span>}
              {media.runtime && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-zinc-400" />
                  {media.runtime}
                </span>
              )}
              {media.language && (
                <span className="inline-flex items-center gap-1.5">
                  <Globe className="h-4 w-4 text-zinc-400" />
                  {media.language}
                </span>
              )}
              {media.rating > 0 && (
                <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
                  <Star className="h-4 w-4 fill-amber-400" />
                  {media.rating.toFixed(1)} / 10
                </span>
              )}
            </div>

            {media.genres?.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {media.genres.map((g) => (
                  <Link
                    key={g}
                    to={`/browse?genre=${encodeURIComponent(g)}`}
                    className="rounded-full bg-zinc-800/80 px-3 py-1 text-xs font-medium text-zinc-300 transition hover:bg-zinc-700 hover:text-white"
                  >
                    {g}
                  </Link>
                ))}
              </div>
            )}

            {media.synopsis && (
              <p className="max-w-3xl text-sm leading-relaxed text-zinc-300 sm:text-base">
                {media.synopsis}
              </p>
            )}

            <div className="grid gap-3 pt-1 text-sm text-zinc-400 sm:grid-cols-2">
              {media.director && (
                <div>
                  <span className="font-medium text-zinc-200">Director: </span>
                  {media.director}
                </div>
              )}
              {media.cast?.length > 0 && (
                <div>
                  <span className="font-medium text-zinc-200">Cast: </span>
                  {media.cast.join(', ')}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleToggleWatchlist}
                  disabled={watchlistBusy}
                  className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition ${
                    inWatchlist
                      ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                      : 'bg-rose-600 text-white hover:bg-rose-500'
                  }`}
                >
                  {inWatchlist ? (
                    <>
                      <Check className="h-4 w-4" />
                      In Watchlist
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-4 w-4" />
                      Add to Watchlist
                    </>
                  )}
                </button>
              ) : (
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-zinc-200 hover:bg-zinc-800"
                >
                  <Bookmark className="h-4 w-4" />
                  Sign in to save to Watchlist
                </Link>
              )}

              {isAuthenticated && customLists.length > 0 && (
                <select
                  aria-label="Add to custom list"
                  defaultValue=""
                  onChange={(e) => {
                    if (e.target.value) {
                      handleToggleCustomList(e.target.value);
                      e.target.value = '';
                    }
                  }}
                  className="rounded-xl border border-zinc-700 bg-zinc-900 px-3.5 py-2.5 text-sm font-medium text-zinc-200 focus:border-rose-500 focus:outline-none"
                >
                  <option value="">+ Add / Remove from List</option>
                  {customLists.map((l) => {
                    const inList = (l.mediaIds || []).some(
                      (m) => (m._id || m).toString() === media._id
                    );
                    return (
                      <option key={l._id} value={l._id}>
                        {inList ? `✓ ${l.title}` : l.title}
                      </option>
                    );
                  })}
                </select>
              )}

              {savedProgress > 0 && activeTrailer?.provider === 'direct' && (
                <span className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-800 bg-zinc-900/80 px-3.5 py-2 text-xs text-zinc-300">
                  <Play className="h-3.5 w-3.5 text-rose-400" />
                  Resuming from {formatDurationSeconds(savedProgress)}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Trailer & Playback Section */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
            Trailer &amp; Demo Playback
          </h2>
          {trailers.length > 1 && (
            <div className="flex flex-wrap gap-2">
              {trailers.map((t, idx) => (
                <button
                  key={`${t.videoUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveTrailerIndex(idx)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    idx === activeTrailerIndex
                      ? 'bg-rose-600 text-white'
                      : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {t.label || `Video ${idx + 1}`}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={activeTrailer?.isLive ? 'grid gap-6 lg:grid-cols-[1fr_340px]' : ''}>
          <VideoPlayer
            trailer={activeTrailer}
            title={media.title}
            initialProgressSeconds={savedProgress}
            onProgress={handleProgressSave}
          />
          {activeTrailer?.isLive && <LiveChat mediaId={media._id} />}
        </div>
      </section>

      {/* Seasons & Episodes Section */}
      {media.type === 'series' && seasons.length > 0 && (
        <section className="space-y-4 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-xl font-bold text-white">Seasons &amp; Episodes</h2>
            <div className="flex flex-wrap gap-2">
              {seasons.map((s, sIdx) => (
                <button
                  key={s.seasonNumber}
                  type="button"
                  onClick={() => {
                    setSelectedSeasonIdx(sIdx);
                    setSelectedEpisodeIdx(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    sIdx === selectedSeasonIdx
                      ? 'bg-rose-600 text-white'
                      : 'border border-zinc-800 bg-zinc-900 text-zinc-300 hover:bg-zinc-800'
                  }`}
                >
                  {s.title || `Season ${s.seasonNumber}`}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(seasons[selectedSeasonIdx]?.episodes || []).map((ep, eIdx) => {
              const isSelected = selectedEpisodeIdx === eIdx;
              return (
                <button
                  key={`${ep.episodeNumber}-${ep.title}`}
                  type="button"
                  onClick={() => setSelectedEpisodeIdx(isSelected ? null : eIdx)}
                  className={`flex flex-col items-start rounded-xl border p-4 text-left transition ${
                    isSelected
                      ? 'border-rose-500 bg-rose-500/10'
                      : 'border-zinc-800 bg-zinc-950/60 hover:border-zinc-700'
                  }`}
                >
                  <div className="flex w-full items-center justify-between text-xs text-zinc-400">
                    <span className="font-semibold text-rose-400">Episode {ep.episodeNumber}</span>
                    {ep.duration && <span>{ep.duration}</span>}
                  </div>
                  <p className="mt-1 font-semibold text-white">{ep.title}</p>
                  {ep.synopsis && (
                    <p className="mt-1 line-clamp-2 text-xs text-zinc-400">{ep.synopsis}</p>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      <ReviewSection
        mediaId={media._id}
        initialUserRating={media.userRating || 0}
        initialReviewCount={media.reviewCount || 0}
      />

      {related.length > 0 && <MediaRow title="More Like This" items={related} />}
    </div>
  );
}
