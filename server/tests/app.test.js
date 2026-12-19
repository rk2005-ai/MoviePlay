const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');

process.env.SQLITE_PATH = ':memory:';
process.env.JWT_SECRET = 'test-only-secret-that-is-long-enough';

const { connectDB, closeDB } = require('../src/config/db');
const Media = require('../src/models/Media');
const User = require('../src/models/User');
const app = require('../src/server');

let server;
let baseUrl;
let mediaId;
let authCookie;

test.before(async () => {
  await connectDB();
  const media = Media.createMedia({
    title: 'SQLite Integration Movie',
    type: 'movie',
    year: 2025,
    rating: 8,
    genres: ['Drama'],
    published: true,
  });
  mediaId = media._id;
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  closeDB();
});

test('GET /api/health returns 200 and ok status', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.success, true);
  assert.equal(body.data.status, 'ok');
});

test('GET /api/auth/me rejects unauthenticated request with 401', async () => {
  const res = await fetch(`${baseUrl}/api/auth/me`);
  assert.equal(res.status, 401);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('GET /api/user/watchlist rejects unauthenticated request with 401', async () => {
  const res = await fetch(`${baseUrl}/api/user/watchlist`);
  assert.equal(res.status, 401);
});

test('GET /api/media/admin/stats rejects unauthenticated request with 401', async () => {
  const res = await fetch(`${baseUrl}/api/media/admin/stats`);
  assert.equal(res.status, 401);
});

test('POST /api/auth/register validates request body and returns 400 on invalid input', async () => {
  const res = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: 'A', email: 'not-an-email', password: '123' }),
  });
  assert.equal(res.status, 400);
  const body = await res.json();
  assert.equal(body.success, false);
  assert.ok(Array.isArray(body.errors) && body.errors.length >= 2);
});

test('GET /api/unknown-route returns 404', async () => {
  const res = await fetch(`${baseUrl}/api/unknown-route`);
  assert.equal(res.status, 404);
  const body = await res.json();
  assert.equal(body.success, false);
});

test('public catalog is stored and queried from SQLite', async () => {
  const res = await fetch(`${baseUrl}/api/media?type=movie&q=sqlite`);
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.data.items.length, 1);
  assert.equal(body.data.items[0]._id, mediaId);
  assert.equal(body.data.items[0].title, 'SQLite Integration Movie');
});

test('registered users can persist watchlist and playback history', async () => {
  const registerRes = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'SQLite Tester',
      email: 'sqlite-tester@example.com',
      password: 'TestPass123',
    }),
  });
  assert.equal(registerRes.status, 201);
  authCookie = registerRes.headers.get('set-cookie').split(';')[0];

  const addRes = await fetch(`${baseUrl}/api/user/watchlist/${mediaId}`, {
    method: 'POST',
    headers: { Cookie: authCookie },
  });
  assert.equal(addRes.status, 200);

  const historyRes = await fetch(`${baseUrl}/api/user/history`, {
    method: 'POST',
    headers: { Cookie: authCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ mediaId, progressSeconds: 95, durationSeconds: 100 }),
  });
  assert.equal(historyRes.status, 200);
  assert.equal((await historyRes.json()).data.completed, true);

  const [watchlistRes, savedHistoryRes] = await Promise.all([
    fetch(`${baseUrl}/api/user/watchlist`, { headers: { Cookie: authCookie } }),
    fetch(`${baseUrl}/api/user/history`, { headers: { Cookie: authCookie } }),
  ]);
  assert.equal((await watchlistRes.json()).data.items[0]._id, mediaId);
  const history = (await savedHistoryRes.json()).data.items;
  assert.equal(history[0].mediaId._id, mediaId);
  assert.equal(history[0].completed, true);
});

test('reviews and custom lists retain relational data', async () => {
  const reviewRes = await fetch(`${baseUrl}/api/media/${mediaId}/reviews`, {
    method: 'POST',
    headers: { Cookie: authCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ rating: 9, comment: 'Great demo title' }),
  });
  assert.equal(reviewRes.status, 200);

  const listRes = await fetch(`${baseUrl}/api/user/lists`, {
    method: 'POST',
    headers: { Cookie: authCookie, 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'SQLite Favorites' }),
  });
  assert.equal(listRes.status, 201);
  const list = (await listRes.json()).data.item;

  const toggleRes = await fetch(`${baseUrl}/api/user/lists/${list._id}/toggle/${mediaId}`, {
    method: 'PATCH',
    headers: { Cookie: authCookie },
  });
  assert.equal(toggleRes.status, 200);
  assert.equal((await toggleRes.json()).data.added, true);

  const [reviewsRes, listsRes] = await Promise.all([
    fetch(`${baseUrl}/api/media/${mediaId}/reviews`),
    fetch(`${baseUrl}/api/user/lists`, { headers: { Cookie: authCookie } }),
  ]);
  assert.equal((await reviewsRes.json()).data.items[0].rating, 9);
  assert.equal((await listsRes.json()).data.items[0].mediaIds[0]._id, mediaId);
});

test('admin statistics query SQLite usage tables', async () => {
  const admin = User.createUser({
    name: 'SQLite Admin',
    email: 'sqlite-admin@example.com',
    passwordHash: 'not-used-in-this-test',
    role: 'admin',
  });
  const token = jwt.sign({ sub: admin._id, role: admin.role }, process.env.JWT_SECRET);
  const res = await fetch(`${baseUrl}/api/media/admin/stats`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(res.status, 200);
  const { data } = await res.json();
  assert.equal(data.total, 1);
  assert.equal(data.totalUsers, 2);
  assert.equal(data.topWatchlisted[0].title, 'SQLite Integration Movie');
});
