import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Edit2,
  Film,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Tv,
  Users,
} from 'lucide-react';
import { mediaApi } from '../api/mediaApi';
import { collectionApi } from '../api/collectionApi';
import { adminApi } from '../api/adminApi';
import { getApiErrorMessage } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import { MediaForm } from '../components/admin/MediaForm';
import { ConfirmDialog } from '../components/common/ConfirmDialog';
import { Loader } from '../components/common/Loader';
import { ErrorMessage } from '../components/common/ErrorMessage';

export default function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('catalog');

  const [items, setItems] = useState([]);
  const [collections, setCollections] = useState([]);
  const [users, setUsers] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    movies: 0,
    series: 0,
    featured: 0,
    published: 0,
    totalUsers: 0,
    topWatchlisted: [],
    topWatched: [],
  });

  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editingMedia, setEditingMedia] = useState(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // New collection form state
  const [colTitle, setColTitle] = useState('');
  const [colDesc, setColDesc] = useState('');
  const [colMediaIds, setColMediaIds] = useState([]);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [listRes, statsRes, colRes, usersRes] = await Promise.all([
        mediaApi.list({ q: search.trim(), limit: 48, includeUnpublished: 'true', sort: 'latest' }),
        mediaApi.getAdminStats(),
        collectionApi.listAdmin(),
        adminApi.listUsers(),
      ]);
      setItems(listRes.items || []);
      setStats(statsRes);
      setCollections(colRes.items || []);
      setUsers(usersRes.items || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load admin dashboard.'));
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleSaveMedia = async (payload) => {
    setSaving(true);
    setFormError('');
    try {
      if (editingMedia) {
        await mediaApi.update(editingMedia._id, payload);
        setFeedback(`Updated "${payload.title}".`);
      } else {
        await mediaApi.create(payload);
        setFeedback(`Created "${payload.title}".`);
      }
      setFormOpen(false);
      setEditingMedia(null);
      await loadDashboard();
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Failed to save media.'));
    } finally {
      setSaving(false);
    }
  };

  const handleQuickToggle = async (media, field) => {
    try {
      const nextValue = !media[field];
      await mediaApi.update(media._id, { [field]: nextValue });
      setItems((prev) =>
        prev.map((m) => (m._id === media._id ? { ...m, [field]: nextValue } : m))
      );
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update status.'));
    }
  };

  const handleDeleteMedia = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await mediaApi.remove(deleteTarget._id);
      setFeedback(`Deleted "${deleteTarget.title}".`);
      setDeleteTarget(null);
      await loadDashboard();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete media.'));
    } finally {
      setDeleting(false);
    }
  };

  const handleCreateCollection = async (e) => {
    e.preventDefault();
    if (!colTitle.trim()) return;
    try {
      await collectionApi.create({
        title: colTitle.trim(),
        description: colDesc.trim(),
        mediaIds: colMediaIds,
        published: true,
      });
      setColTitle('');
      setColDesc('');
      setColMediaIds([]);
      setFeedback('Collection created.');
      await loadDashboard();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to create collection.'));
    }
  };

  const handleDeleteCollection = async (id) => {
    try {
      await collectionApi.remove(id);
      setFeedback('Collection deleted.');
      await loadDashboard();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete collection.'));
    }
  };

  const handleToggleRole = async (u) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    try {
      await adminApi.updateUserRole(u.id, nextRole);
      setFeedback(`Updated ${u.email} to ${nextRole}.`);
      await loadDashboard();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to update user role.'));
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Admin Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Manage catalog titles, curated collections, users, and analytics.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingMedia(null);
            setFormError('');
            setFormOpen(true);
          }}
          className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-rose-500"
        >
          <Plus className="h-4 w-4" />
          Add Media
        </button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        {[
          { label: 'Total Titles', value: stats.total, icon: Film },
          { label: 'Movies', value: stats.movies, icon: Film },
          { label: 'Web Series', value: stats.series, icon: Tv },
          { label: 'Featured', value: stats.featured, icon: Sparkles },
          { label: 'Users', value: stats.totalUsers || 0, icon: Users },
        ].map((stat) => (
          <div key={stat.label} className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
            <div className="flex items-center justify-between text-zinc-400">
              <span className="text-xs font-medium">{stat.label}</span>
              <stat.icon className="h-4 w-4 text-rose-400" />
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-white">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-zinc-800 pb-3">
        {[
          { id: 'catalog', label: 'Catalog', icon: Film },
          { id: 'collections', label: 'Collections', icon: Layers },
          { id: 'users', label: 'Users', icon: Users },
          { id: 'analytics', label: 'Analytics', icon: BarChart3 },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
              activeTab === tab.id
                ? 'bg-rose-600 text-white'
                : 'bg-zinc-900 text-zinc-400 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-950/20 px-4 py-3 text-sm text-emerald-200">
          <span>{feedback}</span>
          <button type="button" onClick={() => setFeedback('')} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {error && <ErrorMessage message={error} onRetry={loadDashboard} />}

      {loading ? (
        <Loader label="Loading dashboard..." />
      ) : activeTab === 'catalog' ? (
        <div className="space-y-4">
          <div className="relative max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter admin table by title..."
              className="w-full rounded-xl border border-zinc-800 bg-zinc-900 py-2 pl-9 pr-3 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
            />
          </div>

          <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/40">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-950/70 text-xs uppercase text-zinc-400">
                <tr>
                  <th className="px-4 py-3">Title</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Year</th>
                  <th className="px-4 py-3">Flags</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/70">
                {items.map((item) => (
                  <tr key={item._id} className="hover:bg-zinc-900/60">
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{item.title}</div>
                      <div className="text-xs text-zinc-500">
                        {item.industry} • {item.language || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3 capitalize text-zinc-300">{item.type}</td>
                    <td className="px-4 py-3 text-zinc-300">{item.year || '—'}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {[
                          { key: 'isFeatured', label: 'Featured' },
                          { key: 'isTrending', label: 'Trending' },
                          { key: 'isLatest', label: 'Latest' },
                          { key: 'published', label: 'Published' },
                        ].map((flag) => (
                          <button
                            key={flag.key}
                            type="button"
                            onClick={() => handleQuickToggle(item, flag.key)}
                            className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition ${
                              item[flag.key]
                                ? 'bg-rose-600/25 text-rose-300 ring-1 ring-rose-500/40'
                                : 'bg-zinc-800 text-zinc-500 hover:text-zinc-300'
                            }`}
                          >
                            {flag.label}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMedia(item);
                            setFormError('');
                            setFormOpen(true);
                          }}
                          aria-label={`Edit ${item.title}`}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-300 hover:bg-zinc-800 hover:text-white"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Delete ${item.title}`}
                          className="rounded-lg border border-zinc-700 p-1.5 text-zinc-400 hover:border-rose-500/50 hover:bg-rose-950/30 hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeTab === 'collections' ? (
        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <form
            onSubmit={handleCreateCollection}
            className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5"
          >
            <h2 className="font-display text-lg font-bold text-white">New Collection</h2>
            <input
              type="text"
              required
              value={colTitle}
              onChange={(e) => setColTitle(e.target.value)}
              placeholder="Collection title (e.g. Weekend Binge)"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
            <input
              type="text"
              value={colDesc}
              onChange={(e) => setColDesc(e.target.value)}
              placeholder="Short description (optional)"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white"
            />
            <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950 p-3">
              <p className="text-xs font-medium text-zinc-400">Select Titles:</p>
              {items.map((m) => (
                <label key={m._id} className="flex cursor-pointer items-center gap-2 text-xs text-zinc-300">
                  <input
                    type="checkbox"
                    checked={colMediaIds.includes(m._id)}
                    onChange={(e) =>
                      setColMediaIds((prev) =>
                        e.target.checked ? [...prev, m._id] : prev.filter((id) => id !== m._id)
                      )
                    }
                  />
                  <span className="truncate">{m.title}</span>
                </label>
              ))}
            </div>
            <button
              type="submit"
              className="w-full rounded-xl bg-rose-600 py-2 text-sm font-semibold text-white hover:bg-rose-500"
            >
              Create Collection
            </button>
          </form>

          <div className="space-y-3">
            {collections.map((col) => (
              <div
                key={col._id}
                className="flex items-center justify-between rounded-2xl border border-zinc-800 bg-zinc-900/40 p-4"
              >
                <div>
                  <h3 className="font-semibold text-white">{col.title}</h3>
                  <p className="text-xs text-zinc-400">
                    {col.mediaIds?.length || 0} titles • {col.description || 'No description'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteCollection(col._id)}
                  className="rounded-lg border border-zinc-700 p-2 text-zinc-400 hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
            {collections.length === 0 && (
              <p className="text-sm text-zinc-500">No curated collections created yet.</p>
            )}
          </div>
        </div>
      ) : activeTab === 'users' ? (
        <div className="overflow-x-auto rounded-2xl border border-zinc-800 bg-zinc-900/40">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-950/70 text-xs uppercase text-zinc-400">
              <tr>
                <th className="px-4 py-3">User</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Watchlist / History</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/70">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-white">{u.name}</div>
                    <div className="text-xs text-zinc-500">{u.email}</div>
                  </td>
                  <td className="px-4 py-3 capitalize text-zinc-300">{u.role}</td>
                  <td className="px-4 py-3 text-xs text-zinc-400">
                    {u.watchlistCount} saved • {u.historyCount} watched
                  </td>
                  <td className="px-4 py-3 text-right">
                    {u.id !== currentUser?.id && (
                      <button
                        type="button"
                        onClick={() => handleToggleRole(u)}
                        className="rounded-lg border border-zinc-700 px-3 py-1 text-xs font-medium text-zinc-200 hover:bg-zinc-800"
                      >
                        Make {u.role === 'admin' ? 'User' : 'Admin'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <h3 className="mb-4 font-display text-lg font-bold text-white">Top Watchlisted</h3>
            <div className="space-y-2.5">
              {(stats.topWatchlisted || []).map((row) => (
                <div key={row._id} className="flex items-center justify-between text-sm">
                  <span className="text-zinc-200">{row.title}</span>
                  <span className="rounded-full bg-rose-500/15 px-2.5 py-0.5 text-xs font-semibold text-rose-400">
                    {row.count} saves
                  </span>
                </div>
              ))}
              {!(stats.topWatchlisted || []).length && (
                <p className="text-xs text-zinc-500">No watchlist activity yet.</p>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-zinc-800 bg-zinc-900/40 p-5">
            <h3 className="mb-4 font-display text-lg font-bold text-white">Top Watched</h3>
            <div className="space-y-2.5">
              {(stats.topWatched || []).map((row) => (
                <div key={row._id} className="flex items-center justify-between text-sm">
                  <span className="text-zinc-200">{row.title}</span>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-semibold text-amber-400">
                    {row.count} plays
                  </span>
                </div>
              ))}
              {!(stats.topWatched || []).length && (
                <p className="text-xs text-zinc-500">No playback activity yet.</p>
              )}
            </div>
          </div>
        </div>
      )}

      {formOpen && (
        <MediaForm
          initialMedia={editingMedia}
          saving={saving}
          error={formError}
          onSubmit={handleSaveMedia}
          onClose={() => {
            setFormOpen(false);
            setEditingMedia(null);
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete media title"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleDeleteMedia}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
