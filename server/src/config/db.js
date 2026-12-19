const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

let database;

const schema = `
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    passwordHash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    resetTokenHash TEXT,
    resetTokenExpires TEXT,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS media (
    id TEXT PRIMARY KEY,
    slug TEXT UNIQUE,
    title TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('movie', 'series')),
    year INTEGER,
    rating REAL NOT NULL DEFAULT 0,
    industry TEXT NOT NULL DEFAULT 'Hollywood',
    language TEXT NOT NULL DEFAULT '',
    platform TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    isFeatured INTEGER NOT NULL DEFAULT 0,
    isTrending INTEGER NOT NULL DEFAULT 0,
    isHDCam INTEGER NOT NULL DEFAULT 0,
    isLatest INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 1,
    userRating REAL NOT NULL DEFAULT 0,
    reviewCount INTEGER NOT NULL DEFAULT 0,
    data TEXT NOT NULL DEFAULT '{}',
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS media_type_published_year ON media(type, published, year DESC);
  CREATE INDEX IF NOT EXISTS media_featured ON media(isFeatured, published);
  CREATE INDEX IF NOT EXISTS media_trending ON media(isTrending, published);
  CREATE INDEX IF NOT EXISTS media_latest ON media(isLatest, published, createdAt DESC);
  CREATE TABLE IF NOT EXISTS watchlist (
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mediaId TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
    createdAt TEXT NOT NULL,
    PRIMARY KEY (userId, mediaId)
  );
  CREATE TABLE IF NOT EXISTS watch_history (
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    mediaId TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
    episodeIndex INTEGER NOT NULL DEFAULT 0,
    progressSeconds REAL NOT NULL DEFAULT 0,
    durationSeconds REAL NOT NULL DEFAULT 0,
    completed INTEGER NOT NULL DEFAULT 0,
    updatedAt TEXT NOT NULL,
    PRIMARY KEY (userId, mediaId, episodeIndex)
  );
  CREATE TABLE IF NOT EXISTS collections (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    slug TEXT UNIQUE,
    description TEXT NOT NULL DEFAULT '',
    sortOrder INTEGER NOT NULL DEFAULT 0,
    published INTEGER NOT NULL DEFAULT 1,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS collection_media (
    collectionId TEXT NOT NULL REFERENCES collections(id) ON DELETE CASCADE,
    mediaId TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (collectionId, mediaId)
  );
  CREATE TABLE IF NOT EXISTS custom_lists (
    id TEXT PRIMARY KEY,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT NOT NULL DEFAULT '',
    isPublic INTEGER NOT NULL DEFAULT 1,
    shareSlug TEXT UNIQUE,
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS custom_list_media (
    listId TEXT NOT NULL REFERENCES custom_lists(id) ON DELETE CASCADE,
    mediaId TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
    position INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (listId, mediaId)
  );
  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    mediaId TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    rating REAL NOT NULL CHECK (rating >= 1 AND rating <= 10),
    comment TEXT NOT NULL DEFAULT '',
    createdAt TEXT NOT NULL,
    updatedAt TEXT NOT NULL,
    UNIQUE (mediaId, userId)
  );
  CREATE TABLE IF NOT EXISTS live_messages (
    id TEXT PRIMARY KEY,
    mediaId TEXT NOT NULL REFERENCES media(id) ON DELETE CASCADE,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    userName TEXT NOT NULL,
    message TEXT NOT NULL,
    createdAt TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS live_messages_media_time ON live_messages(mediaId, createdAt DESC);
`;

function getDatabase() {
  if (!database) {
    const configuredPath = process.env.SQLITE_PATH;
    const filePath =
      configuredPath === ':memory:'
        ? ':memory:'
        : configuredPath
          ? path.resolve(configuredPath)
          : path.resolve(__dirname, '../../data/hdplay4u.sqlite');

    if (filePath !== ':memory:') {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
    }

    database = new Database(filePath);
    database.pragma('journal_mode = WAL');
    database.exec(schema);
  }
  return database;
}

async function connectDB() {
  const db = getDatabase();
  console.log(`SQLite database ready: ${process.env.SQLITE_PATH || 'server/data/hdplay4u.sqlite'}`);
  return db;
}

function closeDB() {
  if (database) {
    database.close();
    database = undefined;
  }
}

module.exports = { connectDB, getDatabase, closeDB };
