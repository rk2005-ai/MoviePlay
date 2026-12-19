const { getDatabase } = require('../config/db');
const { createId, now } = require('./sqliteUtils');
const Media = require('./Media');

function mapUser(row, includeSecrets = false) {
  if (!row) return null;
  const db = getDatabase();
  const watchlist = db
    .prepare('SELECT mediaId FROM watchlist WHERE userId = ? ORDER BY createdAt DESC')
    .all(row.id)
    .map((item) => item.mediaId);
  const watchHistory = db
    .prepare(
      `SELECT mediaId, episodeIndex, progressSeconds, durationSeconds, completed, updatedAt
       FROM watch_history WHERE userId = ? ORDER BY updatedAt DESC`
    )
    .all(row.id)
    .map((item) => ({ ...item, completed: Boolean(item.completed) }));

  const user = {
    _id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    watchlist,
    watchHistory,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    toSafeJSON() {
      return {
        id: this._id,
        name: this.name,
        email: this.email,
        role: this.role,
        watchlist: this.watchlist,
        createdAt: this.createdAt,
        updatedAt: this.updatedAt,
      };
    },
  };

  if (includeSecrets) {
    user.passwordHash = row.passwordHash;
    user.resetTokenHash = row.resetTokenHash;
    user.resetTokenExpires = row.resetTokenExpires;
  }
  return user;
}

function getUserById(id, options) {
  const row = getDatabase().prepare('SELECT * FROM users WHERE id = ?').get(id);
  return mapUser(row, options?.includeSecrets);
}

function getUserByEmail(email, options) {
  const row = getDatabase().prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(email);
  return mapUser(row, options?.includeSecrets);
}

function getUserByResetToken(tokenHash) {
  const row = getDatabase()
    .prepare('SELECT * FROM users WHERE resetTokenHash = ? AND resetTokenExpires > ?')
    .get(tokenHash, now());
  return mapUser(row, true);
}

function createUser({ name, email, passwordHash, role = 'user' }) {
  const id = createId();
  const timestamp = now();
  getDatabase()
    .prepare(
      `INSERT INTO users (id, name, email, passwordHash, role, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
    .run(id, name.trim(), email.trim().toLowerCase(), passwordHash, role, timestamp, timestamp);
  return getUserById(id, { includeSecrets: true });
}

function updateUser(id, updates) {
  const allowed = ['name', 'role', 'passwordHash', 'resetTokenHash', 'resetTokenExpires'];
  const fields = Object.keys(updates).filter((key) => allowed.includes(key));
  if (!fields.length) return getUserById(id, { includeSecrets: true });

  const values = fields.map((key) => updates[key] ?? null);
  const assignments = fields.map((key) => `${key} = ?`);
  assignments.push('updatedAt = ?');
  values.push(now(), id);
  getDatabase().prepare(`UPDATE users SET ${assignments.join(', ')} WHERE id = ?`).run(...values);
  return getUserById(id, { includeSecrets: true });
}

function listUsers() {
  return getDatabase()
    .prepare('SELECT * FROM users ORDER BY createdAt DESC LIMIT 100')
    .all()
    .map((row) => mapUser(row));
}

function countUsers() {
  return getDatabase().prepare('SELECT COUNT(*) AS count FROM users').get().count;
}

function getTopMediaByUsage(table) {
  const joins = {
    watchlist: {
      source: 'watchlist',
      mediaColumn: 'mediaId',
      filters: 'WHERE m.published = 1',
    },
    watch_history: {
      source: 'watch_history',
      mediaColumn: 'mediaId',
      filters: 'WHERE m.published = 1',
    },
  };
  const config = joins[table];
  if (!config) throw new Error('Unsupported media usage table');
  return getDatabase()
    .prepare(
      `SELECT m.id AS _id, m.title, m.type, COUNT(*) AS count
       FROM ${config.source} usage
       JOIN media m ON m.id = usage.${config.mediaColumn}
       ${config.filters}
       GROUP BY m.id ORDER BY count DESC LIMIT 5`
    )
    .all();
}

function updateWatchlist(userId, mediaId, add) {
  const db = getDatabase();
  if (add) {
    db.prepare(
      'INSERT OR IGNORE INTO watchlist (userId, mediaId, createdAt) VALUES (?, ?, ?)'
    ).run(userId, mediaId, now());
  } else {
    db.prepare('DELETE FROM watchlist WHERE userId = ? AND mediaId = ?').run(userId, mediaId);
  }
  return db
    .prepare('SELECT mediaId FROM watchlist WHERE userId = ? ORDER BY createdAt DESC')
    .all(userId)
    .map((item) => item.mediaId);
}

function getWatchlist(userId) {
  return getDatabase()
    .prepare(
      `SELECT m.* FROM watchlist w JOIN media m ON m.id = w.mediaId
       WHERE w.userId = ? AND m.published = 1 ORDER BY w.createdAt DESC`
    )
    .all(userId);
}

function getHistory(userId) {
  return getDatabase()
    .prepare(
      `SELECT h.*, m.id AS catalogMediaId, m.data, m.title, m.slug, m.type, m.year, m.rating, m.industry, m.language,
              m.platform, m.category, m.isFeatured, m.isTrending, m.isHDCam, m.isLatest,
              m.published, m.userRating, m.reviewCount, m.createdAt AS mediaCreatedAt,
              m.updatedAt AS mediaUpdatedAt
       FROM watch_history h JOIN media m ON m.id = h.mediaId
       WHERE h.userId = ? AND m.published = 1 ORDER BY h.updatedAt DESC`
    )
    .all(userId)
    .map((row) => ({
      mediaId: Media.mapMedia({
        ...row,
        id: row.catalogMediaId,
        createdAt: row.mediaCreatedAt,
        updatedAt: row.mediaUpdatedAt,
      }),
      episodeIndex: row.episodeIndex,
      progressSeconds: row.progressSeconds,
      durationSeconds: row.durationSeconds,
      completed: Boolean(row.completed),
      updatedAt: row.updatedAt,
    }));
}

function upsertHistory(userId, item) {
  const timestamp = now();
  getDatabase()
    .prepare(
      `INSERT INTO watch_history
       (userId, mediaId, episodeIndex, progressSeconds, durationSeconds, completed, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(userId, mediaId, episodeIndex) DO UPDATE SET
       progressSeconds = excluded.progressSeconds,
       durationSeconds = excluded.durationSeconds,
       completed = excluded.completed,
       updatedAt = excluded.updatedAt`
    )
    .run(
      userId,
      item.mediaId,
      item.episodeIndex,
      item.progressSeconds,
      item.durationSeconds,
      item.completed ? 1 : 0,
      timestamp
    );
  return timestamp;
}

function removeHistory(userId, mediaId) {
  return getDatabase().prepare('DELETE FROM watch_history WHERE userId = ? AND mediaId = ?').run(userId, mediaId);
}

module.exports = {
  mapUser,
  getUserById,
  getUserByEmail,
  getUserByResetToken,
  createUser,
  updateUser,
  listUsers,
  countUsers,
  getTopMediaByUsage,
  updateWatchlist,
  getWatchlist,
  getHistory,
  upsertHistory,
  removeHistory,
};
