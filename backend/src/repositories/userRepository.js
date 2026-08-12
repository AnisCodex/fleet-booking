const { pool } = require('../config/db');

async function findByEmail(email) {
  const result = await pool.query('SELECT * FROM users WHERE email = $1', [email]);
  return result.rows[0] || null;
}

async function findById(id) {
  const result = await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function findDriversByIds(ids) {
  if (ids.length === 0) return [];
  const result = await pool.query(
    'SELECT id, name, email FROM users WHERE id = ANY($1::int[])',
    [ids]
  );
  return result.rows;
}

module.exports = { findByEmail, findById, findDriversByIds };
