/**
 * Safe one-time Admin Bootstrap Script
 * Usage (Windows PowerShell):
 *   $env:ADMIN_NAME="Admin User"; $env:ADMIN_EMAIL="admin@hdplay4u.local"; $env:ADMIN_PASSWORD="StrongPassword123"; npm run bootstrap:admin
 */
require('dotenv').config();
const bcrypt = require('bcrypt');
const { connectDB, closeDB } = require('../config/db');
const User = require('../models/User');

async function bootstrapAdmin() {
  const name = (process.env.ADMIN_NAME || 'HDPlay4u Admin').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.error('Error: ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required.');
    process.exitCode = 1;
    return;
  }
  if (password.length < 8) {
    console.error('Error: ADMIN_PASSWORD must be at least 8 characters.');
    process.exitCode = 1;
    return;
  }

  try {
    await connectDB();
    const passwordHash = await bcrypt.hash(password, 10);
    const existing = User.getUserByEmail(email);
    if (existing) {
      User.updateUser(existing._id, { role: 'admin', name, passwordHash });
      console.log(`Updated existing user ${email} to admin role.`);
    } else {
      User.createUser({ name, email, passwordHash, role: 'admin' });
      console.log(`Created new admin user: ${email}`);
    }
  } catch (err) {
    console.error('Admin bootstrap failed:', err.message);
    process.exitCode = 1;
  } finally {
    closeDB();
  }
}

bootstrapAdmin();
