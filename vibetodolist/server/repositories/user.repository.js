const { pool } = require('../db/pool');

async function findByEmail(email) {
  const result = await pool.query(
    'SELECT id, email, name, password FROM users WHERE email = $1',
    [email]
  );
  return result.rows[0] || null;
}

async function findById(id) {
  const result = await pool.query('SELECT id FROM users WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function create(email, hashedPassword, name) {
  const result = await pool.query(
    'INSERT INTO users (email, password, name) VALUES ($1, $2, $3) RETURNING id, email, name',
    [email, hashedPassword, name]
  );
  return result.rows[0];
}

module.exports = { findByEmail, findById, create };
