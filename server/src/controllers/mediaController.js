const Media = require('../models/Media');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const { cloudinary, isCloudinaryConfigured } = require('../config/cloudinary');

function uploadBufferToCloudinary(buffer, folder) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve(result);
      }
    );
    stream.end(buffer);
  });
}

async function listMedia(req, res, next) {
  try {
    const options = { ...req.query };
    options.includeUnpublished = req.user?.role === 'admin' && options.includeUnpublished === 'true';
    for (const key of ['page', 'limit', 'year']) {
      if (options[key] !== undefined) options[key] = Number(options[key]);
    }
    for (const key of ['featured', 'trending', 'latest', 'hdcam']) {
      options[key] = options[key] === true || options[key] === 'true';
    }
    const result = Media.listMedia(options);
    return res.status(200).json({
      success: true,
      message: 'Catalog fetched',
      data: result,
    });
  } catch (err) {
    return next(err);
  }
}

async function getFeatured(_req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Featured media fetched',
      data: { items: Media.listByFlag('isFeatured', 'updatedAt DESC', 10) },
    });
  } catch (err) {
    return next(err);
  }
}

async function getTrending(_req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Trending media fetched',
      data: { items: Media.listByFlag('isTrending', 'rating DESC, updatedAt DESC', 16) },
    });
  } catch (err) {
    return next(err);
  }
}

async function getLatest(_req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Latest media fetched',
      data: { items: Media.listByFlag('isLatest', 'year DESC, createdAt DESC', 16) },
    });
  } catch (err) {
    return next(err);
  }
}

async function getLiveMedia(_req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Live streams fetched',
      data: { items: Media.getLiveMedia() },
    });
  } catch (err) {
    return next(err);
  }
}

async function getMediaById(req, res, next) {
  try {
    const media = Media.getMediaById(req.params.id, false);
    if (!media) return next(new AppError('Media not found', 404));
    return res.status(200).json({
      success: true,
      message: 'Media details fetched',
      data: { item: media, related: Media.getRelatedMedia(media) },
    });
  } catch (err) {
    return next(err);
  }
}

async function createMedia(req, res, next) {
  try {
    const media = Media.createMedia(req.body);
    return res.status(201).json({
      success: true,
      message: 'Media created successfully',
      data: { item: media },
    });
  } catch (err) {
    return next(err);
  }
}

async function updateMedia(req, res, next) {
  try {
    const media = Media.updateMedia(req.params.id, req.body);
    if (!media) return next(new AppError('Media not found', 404));
    return res.status(200).json({
      success: true,
      message: 'Media updated successfully',
      data: { item: media },
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteMedia(req, res, next) {
  try {
    const media = Media.deleteMedia(req.params.id);
    if (!media) return next(new AppError('Media not found', 404));
    if (isCloudinaryConfigured()) {
      const publicIds = [media.poster?.publicId, media.backdrop?.publicId].filter(Boolean);
      await Promise.allSettled(publicIds.map((id) => cloudinary.uploader.destroy(id)));
    }
    return res.status(200).json({
      success: true,
      message: 'Media deleted successfully',
      data: {},
    });
  } catch (err) {
    return next(err);
  }
}

async function uploadImage(req, res, next) {
  try {
    if (!isCloudinaryConfigured()) {
      return next(
        new AppError(
          'Cloudinary is not configured. Add CLOUDINARY_* env vars or provide an image URL directly.',
          503
        )
      );
    }
    if (!req.file) return next(new AppError('Image file is required', 400));
    const kind = req.body.kind === 'backdrop' ? 'backdrop' : 'poster';
    const result = await uploadBufferToCloudinary(req.file.buffer, `hdplay4u/${kind}s`);
    return res.status(200).json({
      success: true,
      message: 'Image uploaded successfully',
      data: { url: result.secure_url, publicId: result.public_id },
    });
  } catch (err) {
    return next(err);
  }
}

async function getAdminStats(_req, res, next) {
  try {
    return res.status(200).json({
      success: true,
      message: 'Catalog stats fetched',
      data: {
        ...Media.getMediaStats(),
        totalUsers: User.countUsers(),
        topWatchlisted: User.getTopMediaByUsage('watchlist'),
        topWatched: User.getTopMediaByUsage('watch_history'),
      },
    });
  } catch (err) {
    return next(err);
  }
}

async function tmdbLookup(req, res, next) {
  try {
    const apiKey = process.env.TMDB_API_KEY;
    if (!apiKey) {
      return next(
        new AppError(
          'TMDB_API_KEY is not configured in server/.env. You can still enter media details manually.',
          503
        )
      );
    }
    const q = (req.query.q || '').trim();
    if (!q) return next(new AppError('Search query q is required', 400));
    const kind = req.query.type === 'series' ? 'tv' : 'movie';
    const url = `https://api.themoviedb.org/3/search/${kind}?api_key=${encodeURIComponent(apiKey)}&query=${encodeURIComponent(q)}&include_adult=false`;
    const resp = await fetch(url);
    if (!resp.ok) return next(new AppError('TMDB lookup failed', 502));
    const json = await resp.json();
    const items = (json.results || []).slice(0, 6).map((item) => {
      const dateStr = item.release_date || item.first_air_date || '';
      return {
        tmdbId: item.id,
        title: item.title || item.name || '',
        type: kind === 'tv' ? 'series' : 'movie',
        year: dateStr ? Number(dateStr.slice(0, 4)) : undefined,
        synopsis: item.overview || '',
        rating: item.vote_average ? Number(item.vote_average.toFixed(1)) : 0,
        posterUrl: item.poster_path ? `https://image.tmdb.org/t/p/w500${item.poster_path}` : '',
        backdropUrl: item.backdrop_path ? `https://image.tmdb.org/t/p/w1280${item.backdrop_path}` : '',
      };
    });
    return res.status(200).json({
      success: true,
      message: 'TMDB results fetched',
      data: { items },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listMedia,
  getFeatured,
  getTrending,
  getLatest,
  getLiveMedia,
  getMediaById,
  createMedia,
  updateMedia,
  deleteMedia,
  uploadImage,
  getAdminStats,
  tmdbLookup,
};
