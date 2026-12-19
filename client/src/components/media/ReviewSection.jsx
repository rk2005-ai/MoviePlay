import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Star, Trash2 } from 'lucide-react';
import { mediaApi } from '../../api/mediaApi';
import { getApiErrorMessage } from '../../api/axios';
import { useAuth } from '../../context/AuthContext';

export function ReviewSection({ mediaId, initialUserRating = 0, initialReviewCount = 0 }) {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const [reviews, setReviews] = useState([]);
  const [userRating, setUserRating] = useState(initialUserRating);
  const [reviewCount, setReviewCount] = useState(initialReviewCount);
  const [ratingInput, setRatingInput] = useState(8);
  const [commentInput, setCommentInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadReviews = useCallback(async () => {
    try {
      const res = await mediaApi.getReviews(mediaId);
      setReviews(res.items || []);
    } catch {
      // ignore silently
    }
  }, [mediaId]);

  useEffect(() => {
    setUserRating(initialUserRating);
    setReviewCount(initialReviewCount);
    loadReviews();
  }, [mediaId, initialUserRating, initialReviewCount, loadReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await mediaApi.upsertReview(mediaId, {
        rating: ratingInput,
        comment: commentInput.trim(),
      });
      setUserRating(res.userRating ?? userRating);
      setReviewCount(res.reviewCount ?? reviewCount);
      setCommentInput('');
      await loadReviews();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to submit review.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      const res = await mediaApi.deleteReview(mediaId, reviewId);
      setUserRating(res.userRating ?? 0);
      setReviewCount(res.reviewCount ?? 0);
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete review.'));
    }
  };

  return (
    <section className="space-y-6 rounded-2xl border border-zinc-800/80 bg-zinc-900/40 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <MessageSquare className="h-5 w-5 text-rose-500" />
          <h2 className="font-display text-xl font-bold text-white">User Ratings &amp; Reviews</h2>
        </div>
        <div className="flex items-center gap-2 text-sm text-zinc-300">
          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-white">
            {reviewCount > 0 ? `${userRating} / 10` : 'No ratings yet'}
          </span>
          <span className="text-zinc-500">({reviewCount} review{reviewCount === 1 ? '' : 's'})</span>
        </div>
      </div>

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950/60 p-4">
          {error && <p className="text-xs text-rose-400">{error}</p>}
          <div className="flex flex-wrap items-center gap-3">
            <label htmlFor="review-rating" className="text-sm font-medium text-zinc-300">
              Your Rating:
            </label>
            <select
              id="review-rating"
              value={ratingInput}
              onChange={(e) => setRatingInput(Number(e.target.value))}
              className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-sm text-white focus:border-rose-500 focus:outline-none"
            >
              {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 10
                </option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={commentInput}
            onChange={(e) => setCommentInput(e.target.value)}
            placeholder="Share your thoughts (optional)..."
            className="w-full rounded-xl border border-zinc-700/80 bg-zinc-900 px-3.5 py-2 text-sm text-white placeholder-zinc-500 focus:border-rose-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={submitting}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Post Review'}
          </button>
        </form>
      ) : (
        <p className="text-sm text-zinc-400">
          <Link to="/login" className="font-semibold text-rose-400 hover:text-rose-300">
            Sign in
          </Link>{' '}
          to rate and review this title.
        </p>
      )}

      {reviews.length > 0 && (
        <div className="space-y-3">
          {reviews.map((rev) => {
            const canDelete = isAdmin || rev.userId?._id === user?.id;
            return (
              <div
                key={rev._id}
                className="flex items-start justify-between gap-4 rounded-xl border border-zinc-800/70 bg-zinc-950/40 p-4"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2.5">
                    <span className="text-sm font-semibold text-white">
                      {rev.userId?.name || 'User'}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-amber-500/15 px-2 py-0.5 text-xs font-semibold text-amber-400">
                      <Star className="h-3 w-3 fill-amber-400" />
                      {rev.rating}/10
                    </span>
                  </div>
                  {rev.comment && <p className="text-sm text-zinc-300">{rev.comment}</p>}
                </div>

                {canDelete && (
                  <button
                    type="button"
                    onClick={() => handleDelete(rev._id)}
                    aria-label="Delete review"
                    className="rounded-lg p-1.5 text-zinc-500 hover:bg-zinc-800 hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
