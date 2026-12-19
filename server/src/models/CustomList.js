const crypto = require('crypto');
const { getDatabase } = require('../config/db');
const { createId, now, bool } = require('./sqliteUtils');
const Media = require('./Media');

function mapList(row, populate = true) {
  if (!row) return null;
  const mediaIds = getDatabase()
    .prepare('SELECT mediaId FROM custom_list_media WHERE listId = ? ORDER BY position')
    .all(row.id)
    .map((item) => item.mediaId);
  const result = {
    _id: row.id,
    userId: row.userId,
    title: row.title,
    description: row.description,
    isPublic: Boolean(row.isPublic),
    shareSlug: row.shareSlug,
    mediaIds: populate ? mediaIds.map((id) => Media.getMediaById(id, false)).filter(Boolean) : mediaIds,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
  if (row.userName) result.userId = { _id: row.userId, name: row.userName };
  return result;
}

function getUserLists(userId) {
  return getDatabase()
    .prepare('SELECT * FROM custom_lists WHERE userId = ? ORDER BY updatedAt DESC')
    .all(userId)
    .map((row) => mapList(row));
}

function getList(id, userId) {
  const row = getDatabase()
    .prepare(`SELECT * FROM custom_lists WHERE id = ?${userId ? ' AND userId = ?' : ''}`)
    .get(...(userId ? [id, userId] : [id]));
  return mapList(row, false);
}

function createList(input) {
  const id = createId();
  const timestamp = now();
  const shareSlug = crypto.randomBytes(6).toString('hex');
  getDatabase()
    .prepare(
      `INSERT INTO custom_lists
       (id, userId, title, description, isPublic, shareSlug, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(id, input.userId, input.title, input.description || '', bool(input.isPublic !== false), shareSlug, timestamp, timestamp);
  return getList(id, input.userId);
}

function toggleListMedia(listId, mediaId, userId) {
  const db = getDatabase();
  const exists = db.prepare('SELECT 1 FROM custom_list_media WHERE listId = ? AND mediaId = ?').get(listId, mediaId);
  if (exists) {
    db.prepare('DELETE FROM custom_list_media WHERE listId = ? AND mediaId = ?').run(listId, mediaId);
  } else {
    const position = db
      .prepare('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM custom_list_media WHERE listId = ?')
      .get(listId).next;
    db.prepare('INSERT INTO custom_list_media (listId, mediaId, position) VALUES (?, ?, ?)')
      .run(listId, mediaId, position);
  }
  db.prepare('UPDATE custom_lists SET updatedAt = ? WHERE id = ?').run(now(), listId);
  return { item: mapList(db.prepare('SELECT * FROM custom_lists WHERE id = ?').get(listId), false), added: !exists };
}

function deleteList(id, userId) {
  const item = getList(id, userId);
  if (item) getDatabase().prepare('DELETE FROM custom_lists WHERE id = ? AND userId = ?').run(id, userId);
  return item;
}

function getPublicList(shareSlug) {
  const row = getDatabase()
    .prepare(
      `SELECT l.*, u.name AS userName FROM custom_lists l JOIN users u ON u.id = l.userId
       WHERE l.shareSlug = ? AND l.isPublic = 1`
    )
    .get(shareSlug);
  return mapList(row);
}

module.exports = { getUserLists, getList, createList, toggleListMedia, deleteList, getPublicList };
