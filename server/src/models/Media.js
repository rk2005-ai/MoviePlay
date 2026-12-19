const { getDatabase } = require('../config/db');
const { createId, now, parseJSON, bool } = require('./sqliteUtils');

const COLUMNS = [
  'slug', 'title', 'type', 'year', 'rating', 'industry', 'language', 'platform', 'category',
  'isFeatured', 'isTrending', 'isHDCam', 'isLatest', 'published', 'userRating', 'reviewCount',
];

function mapMedia(row) {
  if (!row) return null;
  const data = parseJSON(row.data, {});
  return {
    ...data,
    _id: row.id,
    slug: row.slug,
    title: row.title,
    type: row.type,
    year: row.year,
    rating: row.rating,
    industry: row.industry,
    language: row.language,
    platform: row.platform,
    category: row.category,
    isFeatured: Boolean(row.isFeatured),
    isTrending: Boolean(row.isTrending),
    isHDCam: Boolean(row.isHDCam),
    isLatest: Boolean(row.isLatest),
    published: Boolean(row.published),
    userRating: row.userRating,
    reviewCount: row.reviewCount,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function normalizeMedia(input, existing = {}) {
  const media = { ...existing, ...input };
  media.poster = media.poster || (media.posterUrl ? { url: media.posterUrl, publicId: '' } : undefined);
  media.backdrop = media.backdrop || (media.backdropUrl ? { url: media.backdropUrl, publicId: '' } : undefined);
  media.posterUrl = media.poster?.url || media.posterUrl || '';
  media.backdropUrl = media.backdrop?.url || media.backdropUrl || '';
  if (!media.slug) {
    media.slug = `${media.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}${media.year ? `-${media.year}` : ''}`;
  }
  return media;
}

function insertMediaRecord(id, media, createdAt, updatedAt) {
  const normalized = normalizeMedia(media);
  const data = { ...normalized };
  for (const column of COLUMNS) delete data[column];
  getDatabase()
    .prepare(
      `INSERT INTO media
       (id, slug, title, type, year, rating, industry, language, platform, category,
        isFeatured, isTrending, isHDCam, isLatest, published, userRating, reviewCount,
        data, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      id,
      normalized.slug,
      normalized.title,
      normalized.type,
      normalized.year ?? null,
      normalized.rating ?? 0,
      normalized.industry || 'Hollywood',
      normalized.language || '',
      normalized.platform || '',
      normalized.category || '',
      bool(normalized.isFeatured),
      bool(normalized.isTrending),
      bool(normalized.isHDCam),
      bool(normalized.isLatest),
      normalized.published === false ? 0 : 1,
      normalized.userRating || 0,
      normalized.reviewCount || 0,
      JSON.stringify(data),
      createdAt,
      updatedAt
    );
  return getMediaById(id);
}

function getMediaById(id, includeUnpublished = true) {
  const row = getDatabase()
    .prepare(`SELECT * FROM media WHERE id = ?${includeUnpublished ? '' : ' AND published = 1'}`)
    .get(id);
  return mapMedia(row);
}

function getMediaBySlug(slug) {
  return mapMedia(getDatabase().prepare('SELECT * FROM media WHERE slug = ?').get(slug));
}

function createMedia(input) {
  const timestamp = now();
  return insertMediaRecord(createId(), input, timestamp, timestamp);
}

function updateMedia(id, updates) {
  const current = getMediaById(id);
  if (!current) return null;
  const merged = normalizeMedia(updates, current);
  const data = { ...merged };
  for (const column of COLUMNS) delete data[column];
  getDatabase()
    .prepare(
      `UPDATE media SET slug = ?, title = ?, type = ?, year = ?, rating = ?, industry = ?,
       language = ?, platform = ?, category = ?, isFeatured = ?, isTrending = ?, isHDCam = ?,
       isLatest = ?, published = ?, userRating = ?, reviewCount = ?, data = ?, updatedAt = ?
       WHERE id = ?`
    )
    .run(
      merged.slug,
      merged.title,
      merged.type,
      merged.year ?? null,
      merged.rating ?? 0,
      merged.industry || 'Hollywood',
      merged.language || '',
      merged.platform || '',
      merged.category || '',
      bool(merged.isFeatured),
      bool(merged.isTrending),
      bool(merged.isHDCam),
      bool(merged.isLatest),
      merged.published === false ? 0 : 1,
      merged.userRating || 0,
      merged.reviewCount || 0,
      JSON.stringify(data),
      now(),
      id
    );
  return getMediaById(id);
}

function deleteMedia(id) {
  const item = getMediaById(id);
  if (item) getDatabase().prepare('DELETE FROM media WHERE id = ?').run(id);
  return item;
}

function listMedia(options = {}) {
  const db = getDatabase();
  const includeUnpublished = options.includeUnpublished === true;
  const rows = db
    .prepare(`SELECT * FROM media${includeUnpublished ? '' : ' WHERE published = 1'}`)
    .all();
  let items = rows.map(mapMedia);

  for (const key of ['type', 'industry', 'language', 'platform', 'year']) {
    if (options[key]) {
      items = items.filter((item) =>
        String(item[key] || '').toLowerCase() === String(options[key]).toLowerCase()
      );
    }
  }
  if (options.genre) {
    items = items.filter((item) => (item.genres || []).some((genre) =>
      String(genre).toLowerCase() === String(options.genre).toLowerCase()
    ));
  }
  for (const [option, property] of [
    ['featured', 'isFeatured'], ['trending', 'isTrending'], ['latest', 'isLatest'], ['hdcam', 'isHDCam'],
  ]) {
    if (options[option] === true) items = items.filter((item) => item[property]);
  }
  if (options.q) {
    const query = options.q.toLowerCase();
    items = items.filter((item) =>
      [item.title, item.director, ...(item.genres || []), ...(item.cast || [])]
        .some((value) => String(value || '').toLowerCase().includes(query))
    );
  }

  const sorters = {
    latest: (a, b) => Number(b.isLatest) - Number(a.isLatest) || b.createdAt.localeCompare(a.createdAt),
    year: (a, b) => (b.year || 0) - (a.year || 0) || b.createdAt.localeCompare(a.createdAt),
    rating: (a, b) => b.rating - a.rating || (b.year || 0) - (a.year || 0),
    title: (a, b) => a.title.localeCompare(b.title),
  };
  items.sort(sorters[options.sort] || sorters.latest);
  const totalItems = items.length;
  const page = Math.max(1, Number(options.page) || 1);
  const limit = Math.max(1, Number(options.limit) || 24);
  return {
    items: items.slice((page - 1) * limit, page * limit),
    pagination: { page, limit, totalItems, totalPages: Math.ceil(totalItems / limit) },
  };
}

function listByFlag(flag, sort, limit) {
  const allowedFlags = ['isFeatured', 'isTrending', 'isLatest'];
  if (!allowedFlags.includes(flag)) return [];
  const order = sort || 'updatedAt DESC';
  return getDatabase()
    .prepare(`SELECT * FROM media WHERE published = 1 AND ${flag} = 1 ORDER BY ${order} LIMIT ?`)
    .all(limit)
    .map(mapMedia);
}

function getLiveMedia() {
  return getDatabase()
    .prepare("SELECT * FROM media WHERE published = 1 AND data LIKE '%\"isLive\":true%' ORDER BY updatedAt DESC LIMIT 24")
    .all()
    .map(mapMedia)
    .filter((item) => (item.trailers || []).some((trailer) => trailer.isLive));
}

function getRelatedMedia(media, limit = 8) {
  return getDatabase()
    .prepare('SELECT * FROM media WHERE published = 1 AND id != ? ORDER BY rating DESC')
    .all(media._id)
    .map(mapMedia)
    .filter((item) =>
      item.industry === media.industry ||
      (item.genres || []).some((genre) => (media.genres || []).includes(genre))
    )
    .slice(0, limit);
}

function updateRating(id, userRating, reviewCount) {
  getDatabase()
    .prepare('UPDATE media SET userRating = ?, reviewCount = ?, updatedAt = ? WHERE id = ?')
    .run(userRating, reviewCount, now(), id);
  return getMediaById(id);
}

function getMediaStats() {
  const db = getDatabase();
  const count = (where = '') => db.prepare(`SELECT COUNT(*) AS count FROM media ${where}`).get().count;
  return {
    total: count(),
    movies: count("WHERE type = 'movie'"),
    series: count("WHERE type = 'series'"),
    featured: count('WHERE isFeatured = 1'),
    published: count('WHERE published = 1'),
  };
}

module.exports = {
  mapMedia,
  getMediaById,
  getMediaBySlug,
  createMedia,
  updateMedia,
  deleteMedia,
  listMedia,
  listByFlag,
  getLiveMedia,
  getRelatedMedia,
  updateRating,
  getMediaStats,
};
