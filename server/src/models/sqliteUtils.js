const crypto = require('crypto');

function createId() {
  return crypto.randomBytes(12).toString('hex');
}

function now() {
  return new Date().toISOString();
}

function parseJSON(value, fallback = []) {
  if (typeof value !== 'string') return fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function bool(value) {
  return value ? 1 : 0;
}

module.exports = { createId, now, parseJSON, bool };
