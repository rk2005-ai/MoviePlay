import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Film, PlayCircle } from 'lucide-react';
import { mediaApi } from '../api/mediaApi';
import { userApi } from '../api/userApi';
import { collectionApi } from '../api/collectionApi';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { HeroBanner } from '../components/media/HeroBanner';
import { MediaRow } from '../components/media/MediaRow';
import { PosterCard } from '../components/media/PosterCard';
import { HeroSkeleton, MediaGridSkeleton } from '../components/common/Skeleton';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';

export default function Home() {
  const { isAuthenticated } = useAuth();
  const [featured, setFeatured] = useState([]);
  const [trending, setTrending] = useState([]);
  const [latest, setLatest] = useState([]);
  const [movies, setMovies] = useState([]);
  const [series, setSeries] = useState([]);
  const [liveItems, setLiveItems] = useState([]);
  const [collections, setCollections] = useState([]);
  const [continueWatching, setContinueWatching] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadHome = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [featRes, trendRes, latestRes, moviesRes, seriesRes, liveRes, collRes] = await Promise.all([
        mediaApi.getFeatured(),
        mediaApi.getTrending(),
        mediaApi.getLatest(),
        mediaApi.list({ type: 'movie', limit: 12, sort: 'rating' }),
        mediaApi.list({ type: 'series', limit: 12, sort: 'rating' }),
        mediaApi.getLive().catch(() => ({ items: [] })),
        collectionApi.listPublic().catch(() => ({ items: [] })),
      ]);

      setFeatured(featRes.items || []);
      setTrending(trendRes.items || []);
      setLatest(latestRes.items || []);
      setMovies(moviesRes.items || []);
      setSeries(seriesRes.items || []);
      setLiveItems(liveRes.items || []);
      setCollections(collRes.items || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load catalog.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHome();
  }, [loadHome]);

  useEffect(() => {
    if (!isAuthenticated) {
      setContinueWatching([]);
      return;
    }
    userApi
      .getHistory()
      .then((res) => {
        const incomplete = (res.items || []).filter((item) => !item.completed && item.mediaId);
        setContinueWatching(incomplete);
      })
      .catch(() => {
        setContinueWatching([]);
      });
  }, [isAuthenticated]);

  if (loading) {
    return (
      <div className="space-y-10">
        <HeroSkeleton />
        <MediaGridSkeleton count={6} />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={loadHome} />;
  }

  const hasAnyCatalog =
    featured.length > 0 || trending.length > 0 || latest.length > 0 || movies.length > 0;

  if (!hasAnyCatalog) {
    return (
      <EmptyState
        icon={Film}
        title="Your catalog is empty"
        description="Run the database seed script or add titles from the Admin Dashboard to get started."
        action={
          <Link
            to="/browse"
            className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
          >
            Go to Browse
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-12">
      <HeroBanner items={featured.length ? featured : trending.slice(0, 3)} />

      {continueWatching.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <PlayCircle className="h-5 w-5 text-rose-500" />
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Continue Watching
            </h2>
          </div>
          <div className="no-scrollbar flex gap-4 overflow-x-auto pb-2">
            {continueWatching.map((entry) => {
              const pct =
                entry.durationSeconds > 0
                  ? Math.round((entry.progressSeconds / entry.durationSeconds) * 100)
                  : 15;
              return (
                <div key={entry.mediaId._id} className="w-40 shrink-0 sm:w-44 md:w-48">
                  <PosterCard media={entry.mediaId} progressPercent={pct} />
                </div>
              );
            })}
          </div>
        </section>
      )}

      {liveItems.length > 0 && <MediaRow title="Live Now" items={liveItems} viewAllTo="/live" />}
      <MediaRow title="Trending Now" items={trending} viewAllTo="/browse?sort=rating" />
      <MediaRow title="Latest Releases" items={latest} viewAllTo="/browse?sort=latest" />
      <MediaRow title="Popular Movies" items={movies} viewAllTo="/browse?type=movie" />
      <MediaRow title="Web Series" items={series} viewAllTo="/browse?type=series" />
      {collections.map((col) => (
        <MediaRow key={col._id} title={col.title} items={col.mediaIds || []} />
      ))}
    </div>
  );
}
