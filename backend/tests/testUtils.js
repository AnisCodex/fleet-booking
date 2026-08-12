const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../src/config/db');

async function createUser({ name, email, role, password = 'Password123!' }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const result = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [name, email, passwordHash, role]
  );
  return result.rows[0];
}

function tokenFor(user) {
  return jwt.sign(
    { id: user.id, role: user.role, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: '1h' }
  );
}

async function resetDb() {
  await pool.query('TRUNCATE ride_status_history, rides, users RESTART IDENTITY CASCADE');
}

module.exports = { createUser, tokenFor, resetDb, pool };
