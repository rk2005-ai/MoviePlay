import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { mediaApi } from '../api/mediaApi';
import { getApiErrorMessage } from '../api/axios';
import { MediaFilters } from '../components/media/MediaFilters';
import { MediaGrid } from '../components/media/MediaGrid';
import { MediaGridSkeleton } from '../components/common/Skeleton';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';

const DEFAULT_FILTERS = {
  type: '',
  industry: '',
  language: '',
  genre: '',
  platform: '',
  q: '',
  sort: 'latest',
  page: 1,
};

export default function Browse() {
  const [searchParams, setSearchParams] = useSearchParams();

  const filters = {
    type: searchParams.get('type') || '',
    industry: searchParams.get('industry') || '',
    language: searchParams.get('language') || '',
    genre: searchParams.get('genre') || '',
    platform: searchParams.get('platform') || '',
    q: searchParams.get('q') || '',
    sort: searchParams.get('sort') || 'latest',
    page: Math.max(1, Number(searchParams.get('page')) || 1),
  };

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, totalItems: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set(key, String(value));
    } else {
      next.delete(key);
    }
    if (key !== 'page') {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const resetFilters = () => {
    setSearchParams({});
  };

  const fetchCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await mediaApi.list({
        ...filters,
        limit: 24,
      });
      setItems(res.items || []);
      setPagination(res.pagination || { page: 1, totalPages: 1, totalItems: 0 });
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load catalog.'));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams.toString()]);

  useEffect(() => {
    fetchCatalog();
  }, [fetchCatalog]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Browse Catalog
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {loading
              ? 'Searching catalog...'
              : `${pagination.totalItems || 0} title${pagination.totalItems === 1 ? '' : 's'} found`}
          </p>
        </div>
      </div>

      <MediaFilters filters={filters} onChange={updateFilter} onReset={resetFilters} />

      {loading ? (
        <MediaGridSkeleton count={12} />
      ) : error ? (
        <ErrorMessage message={error} onRetry={fetchCatalog} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Film}
          title="No matching titles"
          description="Try adjusting your search query or clearing some filters."
          action={
            <button
              type="button"
              onClick={resetFilters}
              className="rounded-xl bg-rose-600 px-5 py-2 text-sm font-semibold text-white hover:bg-rose-500"
            >
              Reset Filters
            </button>
          }
        />
      ) : (
        <>
          <MediaGrid items={items} />

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                type="button"
                disabled={pagination.page <= 1}
                onClick={() => updateFilter('page', pagination.page - 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
                Prev
              </button>
              <span className="text-sm text-zinc-400">
                Page <strong className="text-white">{pagination.page}</strong> of{' '}
                {pagination.totalPages}
              </span>
              <button
                type="button"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => updateFilter('page', pagination.page + 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-sm font-medium text-zinc-200 transition hover:bg-zinc-800 disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
