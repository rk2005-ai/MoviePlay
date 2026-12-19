const Media = require('../models/Media');
const User = require('../models/User');
const AppError = require('../utils/AppError');

const COMPLETION_THRESHOLD = 0.9;

async function getWatchlist(req, res, next) {
  try {
    const items = User.getWatchlist(req.user._id).map(Media.mapMedia);
    return res.status(200).json({
      success: true,
      message: 'Watchlist fetched',
      data: { items },
    });
  } catch (err) {
    return next(err);
  }
}

async function addToWatchlist(req, res, next) {
  try {
    const { mediaId } = req.params;
    const media = Media.getMediaById(mediaId, false);
    if (!media) return next(new AppError('Media not found', 404));
    const watchlist = User.updateWatchlist(req.user._id, mediaId, true);
    return res.status(200).json({
      success: true,
      message: 'Added to watchlist',
      data: { watchlist },
    });
  } catch (err) {
    return next(err);
  }
}

async function removeFromWatchlist(req, res, next) {
  try {
    const watchlist = User.updateWatchlist(req.user._id, req.params.mediaId, false);
    return res.status(200).json({
      success: true,
      message: 'Removed from watchlist',
      data: { watchlist },
    });
  } catch (err) {
    return next(err);
  }
}

async function getHistory(req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Watch history fetched',
      data: { items: User.getHistory(req.user._id) },
    });
  } catch (err) {
    return next(err);
  }
}

async function upsertHistory(req, res, next) {
  try {
    const { mediaId, episodeIndex = 0, progressSeconds, durationSeconds } = req.body;
    const media = Media.getMediaById(mediaId, false);
    if (!media) return next(new AppError('Media not found', 404));
    const completed = durationSeconds > 0 && progressSeconds / durationSeconds >= COMPLETION_THRESHOLD;
    const updatedAt = User.upsertHistory(req.user._id, {
      mediaId,
      episodeIndex,
      progressSeconds,
      durationSeconds,
      completed,
    });
    return res.status(200).json({
      success: true,
      message: 'Playback progress saved',
      data: { mediaId, episodeIndex, progressSeconds, durationSeconds, completed, updatedAt },
    });
  } catch (err) {
    return next(err);
  }
}

async function removeHistory(req, res, next) {
  try {
    User.removeHistory(req.user._id, req.params.mediaId);
    return res.status(200).json({
      success: true,
      message: 'Removed from watch history',
      data: {},
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getWatchlist,
  addToWatchlist,
  removeFromWatchlist,
  getHistory,
  upsertHistory,
  removeHistory,
};
