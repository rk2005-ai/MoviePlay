const { getDatabase } = require('../config/db');
const { createId, now, bool } = require('./sqliteUtils');
const Media = require('./Media');

function mapCollection(row) {
  if (!row) return null;
  const mediaIds = getDatabase()
    .prepare('SELECT mediaId FROM collection_media WHERE collectionId = ? ORDER BY position')
    .all(row.id)
    .map((item) => item.mediaId);
  return {
    _id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    order: row.sortOrder,
    published: Boolean(row.published),
    mediaIds,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function populateMedia(ids, publishedOnly = true) {
  return ids.map((id) => Media.getMediaById(id, !publishedOnly)).filter(Boolean);
}

function listCollections(admin = false) {
  const rows = getDatabase()
    .prepare(`SELECT * FROM collections${admin ? '' : ' WHERE published = 1'} ORDER BY sortOrder, createdAt DESC`)
    .all();
  return rows.map((row) => {
    const item = mapCollection(row);
    item.mediaIds = populateMedia(item.mediaIds, !admin);
    if (admin) {
      item.mediaIds = item.mediaIds.map(({ _id, title, type, year, posterUrl }) => ({ _id, title, type, year, posterUrl }));
    }
    return item;
  });
}

function getCollectionById(id) {
  return mapCollection(getDatabase().prepare('SELECT * FROM collections WHERE id = ?').get(id));
}

function createCollection(input) {
  const id = createId();
  const timestamp = now();
  const slug = input.slug || input.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const db = getDatabase();
  db.transaction(() => {
    db.prepare(
      `INSERT INTO collections (id, title, slug, description, sortOrder, published, createdAt, updatedAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(id, input.title, slug, input.description || '', input.order || 0, bool(input.published !== false), timestamp, timestamp);
    (input.mediaIds || []).forEach((mediaId, position) => {
      db.prepare('INSERT OR IGNORE INTO collection_media (collectionId, mediaId, position) VALUES (?, ?, ?)')
        .run(id, mediaId, position);
    });
  })();
  return getCollectionById(id);
}

function updateCollection(id, updates) {
  const existing = getCollectionById(id);
  if (!existing) return null;
  const merged = { ...existing, ...updates };
  const db = getDatabase();
  db.transaction(() => {
    db.prepare(
      `UPDATE collections SET title = ?, slug = ?, description = ?, sortOrder = ?, published = ?, updatedAt = ?
       WHERE id = ?`
    ).run(
      merged.title,
      merged.slug || merged.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
      merged.description || '',
      merged.order || 0,
      bool(merged.published !== false),
      now(),
      id
    );
    if (updates.mediaIds) {
      db.prepare('DELETE FROM collection_media WHERE collectionId = ?').run(id);
      updates.mediaIds.forEach((mediaId, position) => {
        db.prepare('INSERT OR IGNORE INTO collection_media (collectionId, mediaId, position) VALUES (?, ?, ?)')
          .run(id, mediaId, position);
      });
    }
  })();
  return getCollectionById(id);
}

function deleteCollection(id) {
  const item = getCollectionById(id);
  if (item) getDatabase().prepare('DELETE FROM collections WHERE id = ?').run(id);
  return item;
}

module.exports = { listCollections, getCollectionById, createCollection, updateCollection, deleteCollection };
