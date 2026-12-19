import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Radio } from 'lucide-react';
import { mediaApi } from '../api/mediaApi';
import { getApiErrorMessage } from '../api/axios';
import { MediaGrid } from '../components/media/MediaGrid';
import { MediaGridSkeleton } from '../components/common/Skeleton';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';

export default function Live() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadLive = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mediaApi.getLive();
      setItems(res.items || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load live streams.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLive();
  }, [loadLive]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-600/20 text-rose-500">
          <Radio className="h-5 w-5 animate-pulse" />
        </span>
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">Live Streams</h1>
          <p className="text-sm text-zinc-400">
            Active live broadcasts and HLS streams on HDPlay 4u.
          </p>
        </div>
      </div>

      {loading ? (
        <MediaGridSkeleton count={6} />
      ) : error ? (
        <ErrorMessage message={error} onRetry={loadLive} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Radio}
          title="No live broadcasts right now"
          description="Admins can mark any HLS (.m3u8) or YouTube stream as Live from the Admin Dashboard."
          action={
            <Link
              to="/browse"
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-500"
            >
              Browse Catalog
            </Link>
          }
        />
      ) : (
        <MediaGrid items={items} />
      )}
    </div>
  );
}
