const { getDatabase } = require('../config/db');
const { createId, now } = require('./sqliteUtils');

function listMessages(mediaId) {
  const db = getDatabase();
  db.prepare("DELETE FROM live_messages WHERE datetime(createdAt) < datetime('now', '-7 days')").run();
  return db
    .prepare('SELECT * FROM live_messages WHERE mediaId = ? ORDER BY createdAt DESC LIMIT 50')
    .all(mediaId)
    .reverse()
    .map((row) => ({
      _id: row.id,
      mediaId: row.mediaId,
      userId: row.userId,
      userName: row.userName,
      message: row.message,
      createdAt: row.createdAt,
    }));
}

function createMessage({ mediaId, userId, userName, message }) {
  const id = createId();
  const createdAt = now();
  getDatabase()
    .prepare(
      'INSERT INTO live_messages (id, mediaId, userId, userName, message, createdAt) VALUES (?, ?, ?, ?, ?, ?)'
    )
    .run(id, mediaId, userId, userName, message, createdAt);
  return { _id: id, mediaId, userId, userName, message, createdAt };
}

module.exports = { listMessages, createMessage };
