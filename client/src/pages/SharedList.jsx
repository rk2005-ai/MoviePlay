import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Film, List } from 'lucide-react';
import { userApi } from '../api/userApi';
import { getApiErrorMessage } from '../api/axios';
import { MediaGrid } from '../components/media/MediaGrid';
import { Loader } from '../components/common/Loader';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';

export default function SharedList() {
  const { slug } = useParams();
  const [list, setList] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await userApi.getSharedList(slug);
      setList(res.item);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Shared list not found.'));
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    loadList();
  }, [loadList]);

  if (loading) return <Loader fullScreen label="Loading shared list..." />;
  if (error) return <ErrorMessage message={error} onRetry={loadList} />;
  if (!list) return null;

  return (
    <div className="space-y-6">
      <Link
        to="/browse"
        className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Browse catalog
      </Link>

      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-rose-600/20 text-rose-400">
          <List className="h-6 w-6" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">{list.title}</h1>
          <p className="text-sm text-zinc-400">
            Curated by {list.userId?.name || 'HDPlay 4u User'} • {list.mediaIds?.length || 0} titles
          </p>
        </div>
      </div>

      {list.mediaIds?.length ? (
        <MediaGrid items={list.mediaIds} />
      ) : (
        <EmptyState
          icon={Film}
          title="This list has no titles yet"
          description="Titles added to this list will appear here."
        />
      )}
    </div>
  );
}
