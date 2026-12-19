const Media = require('../models/Media');
const Review = require('../models/Review');
const AppError = require('../utils/AppError');

function mapReview(row) {
  return {
    _id: row.id,
    mediaId: row.mediaId,
    userId: { _id: row.userId, name: row.userName },
    rating: row.rating,
    comment: row.comment,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function recalculateMediaRating(mediaId) {
  const { userRating, reviewCount } = Review.getReviewSummary(mediaId);
  const roundedRating = Number(userRating.toFixed(1));
  Media.updateRating(mediaId, roundedRating, reviewCount);
  return { userRating: roundedRating, reviewCount };
}

async function listReviews(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Reviews fetched',
      data: { items: Review.listReviews(req.params.id) },
    });
  } catch (err) {
    return next(err);
  }
}

async function upsertReview(req, res, next) {
  try {
    const { id: mediaId } = req.params;
    if (!Media.getMediaById(mediaId, false)) return next(new AppError('Media not found', 404));
    const row = Review.saveReview({
      mediaId,
      userId: req.user._id,
      rating: req.body.rating,
      comment: req.body.comment,
    });
    const summary = recalculateMediaRating(mediaId);
    return res.status(200).json({
      success: true,
      message: 'Review saved',
      data: { item: mapReview(row), ...summary },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteReview(req, res, next) {
  try {
    const { id: mediaId, reviewId } = req.params;
    const review = Review.getReview(reviewId, mediaId);
    if (!review) return next(new AppError('Review not found', 404));
    if (review.userId !== req.user._id && req.user.role !== 'admin') {
      return next(new AppError('Not authorized to delete this review', 403));
    }
    Review.deleteReview(reviewId);
    const summary = recalculateMediaRating(mediaId);
    return res.status(200).json({ success: true, message: 'Review deleted', data: summary });
  } catch (err) {
    return next(err);
  }
}

module.exports = { listReviews, upsertReview, deleteReview };
