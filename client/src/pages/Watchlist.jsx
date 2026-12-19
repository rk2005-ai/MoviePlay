import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, Check, Copy, ListPlus, PlayCircle, Trash2 } from 'lucide-react';
import { userApi } from '../api/userApi';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { PosterCard } from '../components/media/PosterCard';
import { MediaGridSkeleton } from '../components/common/Skeleton';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { EmptyState } from '../components/common/EmptyState';
import { formatDurationSeconds } from '../utils/video';

export default function Watchlist() {
  const { removeFromWatchlist } = useAuth();
  const [watchlist, setWatchlist] = useState([]);
  const [history, setHistory] = useState([]);
  const [customLists, setCustomLists] = useState([]);
  const [newListTitle, setNewListTitle] = useState('');
  const [copiedSlug, setCopiedSlug] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [wlRes, histRes, listsRes] = await Promise.all([
        userApi.getWatchlist(),
        userApi.getHistory(),
        userApi.getLists(),
      ]);
      setWatchlist(wlRes.items || []);
      setHistory((histRes.items || []).filter((item) => !item.completed && item.mediaId));
      setCustomLists(listsRes.items || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load your watchlist.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRemoveWatchlist = async (mediaId) => {
    try {
      await removeFromWatchlist(mediaId);
      setWatchlist((prev) => prev.filter((item) => item._id !== mediaId));
    } catch {
      // ignore
    }
  };

  const handleRemoveHistory = async (mediaId) => {
    try {
      await userApi.removeHistory(mediaId);
      setHistory((prev) => prev.filter((entry) => entry.mediaId?._id !== mediaId));
    } catch {
      // ignore
    }
  };

  const handleCreateList = async (e) => {
    e.preventDefault();
    if (newListTitle.trim().length < 2) return;
    try {
      const res = await userApi.createList({ title: newListTitle.trim(), isPublic: true });
      setCustomLists((prev) => [res.item, ...prev]);
      setNewListTitle('');
    } catch {
      // ignore
    }
  };

  const handleDeleteList = async (listId) => {
    try {
      await userApi.deleteList(listId);
      setCustomLists((prev) => prev.filter((l) => l._id !== listId));
    } catch {
      // ignore
    }
  };

  const handleCopyShareLink = (slug) => {
    const url = `${window.location.origin}/lists/${slug}`;
    navigator.clipboard?.writeText(url);
    setCopiedSlug(slug);
    setTimeout(() => setCopiedSlug(''), 2000);
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">My Watchlist</h1>
        <MediaGridSkeleton count={6} />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} onRetry={loadData} />;
  }

  return (
    <div className="space-y-12">
      {history.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <PlayCircle className="h-5 w-5 text-rose-500" />
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Continue Watching
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {history.map((entry) => {
              const media = entry.mediaId;
              const pct =
                entry.durationSeconds > 0
                  ? Math.round((entry.progressSeconds / entry.durationSeconds) * 100)
                  : 15;
              return (
                <div key={media._id} className="space-y-2">
                  <PosterCard media={media} progressPercent={pct} />
                  <div className="flex items-center justify-between px-1 text-xs text-zinc-400">
                    <span>{formatDurationSeconds(entry.progressSeconds)} watched</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveHistory(media._id)}
                      title="Remove from history"
                      aria-label={`Remove ${media.title} from history`}
                      className="text-zinc-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
              My Watchlist
            </h1>
            <p className="mt-1 text-sm text-zinc-400">
              {watchlist.length} saved title{watchlist.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>

        {watchlist.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="Your watchlist is empty"
            description="Bookmark movies or web series while browsing to keep track of what you want to watch."
            action={
              <Link
                to="/browse"
                className="rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-500"
              >
                Browse Catalog
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {watchlist.map((item) => (
              <div key={item._id} className="space-y-2">
                <PosterCard media={item} />
                <button
                  type="button"
                  onClick={() => handleRemoveWatchlist(item._id)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-zinc-800 bg-zinc-900/70 py-1.5 text-xs font-medium text-zinc-400 transition hover:border-rose-500/40 hover:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Custom Shareable Lists */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2">
            <ListPlus className="h-5 w-5 text-rose-500" />
            <h2 className="font-display text-xl font-bold text-white sm:text-2xl">
              Custom Shareable Lists
            </h2>
          </div>

          <form onSubmit={handleCreateList} className="flex gap-2">
            <input
              type="text"
              value={newListTitle}
              onChange={(e) => setNewListTitle(e.target.value)}
              placeholder="New list name..."
              className="rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-xl bg-rose-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Create
            </button>
          </form>
        </div>

        {customLists.length === 0 ? (
          <p className="text-sm text-zinc-500">
            Create a custom list to group titles and share a public link with friends.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {customLists.map((list) => (
              <div
                key={list._id}
                className="flex flex-col justify-between rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4"
              >
                <div>
                  <Link
                    to={`/lists/${list.shareSlug}`}
                    className="font-display text-lg font-bold text-white hover:text-rose-400"
                  >
                    {list.title}
                  </Link>
                  <p className="mt-1 text-xs text-zinc-400">
                    {list.mediaIds?.length || 0} title{list.mediaIds?.length === 1 ? '' : 's'}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-zinc-800 pt-3">
                  <button
                    type="button"
                    onClick={() => handleCopyShareLink(list.shareSlug)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 hover:text-rose-300"
                  >
                    {copiedSlug === list.shareSlug ? (
                      <>
                        <Check className="h-3.5 w-3.5" /> Copied link
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" /> Copy share link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteList(list._id)}
                    aria-label={`Delete ${list.title}`}
                    className="text-zinc-500 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
