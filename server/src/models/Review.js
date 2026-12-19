const { getDatabase } = require('../config/db');
const { createId, now } = require('./sqliteUtils');

function listReviews(mediaId) {
  return getDatabase()
    .prepare(
      `SELECT r.*, u.name AS userName FROM reviews r JOIN users u ON u.id = r.userId
       WHERE r.mediaId = ? ORDER BY r.updatedAt DESC LIMIT 50`
    )
    .all(mediaId)
    .map((row) => ({
      _id: row.id,
      mediaId: row.mediaId,
      userId: { _id: row.userId, name: row.userName },
      rating: row.rating,
      comment: row.comment,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    }));
}

function saveReview({ mediaId, userId, rating, comment }) {
  const db = getDatabase();
  const existing = db.prepare('SELECT * FROM reviews WHERE mediaId = ? AND userId = ?').get(mediaId, userId);
  const timestamp = now();
  const id = existing ? existing.id : createId();
  db.prepare(
    `INSERT INTO reviews (id, mediaId, userId, rating, comment, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(mediaId, userId) DO UPDATE SET rating = excluded.rating, comment = excluded.comment, updatedAt = excluded.updatedAt`
  ).run(id, mediaId, userId, rating, comment || '', existing?.createdAt || timestamp, timestamp);
  return db.prepare(
    `SELECT r.*, u.name AS userName FROM reviews r JOIN users u ON u.id = r.userId WHERE r.id = ?`
  ).get(id);
}

function getReview(id, mediaId) {
  return getDatabase().prepare('SELECT * FROM reviews WHERE id = ? AND mediaId = ?').get(id, mediaId);
}

function deleteReview(id) {
  return getDatabase().prepare('DELETE FROM reviews WHERE id = ?').run(id);
}

function getReviewSummary(mediaId) {
  return getDatabase()
    .prepare('SELECT COALESCE(AVG(rating), 0) AS userRating, COUNT(*) AS reviewCount FROM reviews WHERE mediaId = ?')
    .get(mediaId);
}

module.exports = { listReviews, saveReview, getReview, deleteReview, getReviewSummary };
