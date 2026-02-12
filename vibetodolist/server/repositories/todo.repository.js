const { pool } = require('../db/pool');

const SELECT_FIELDS = `id, user_id AS "userId", title, description, due_date AS "dueDate",
              completed, created_at AS "createdAt", updated_at AS "updatedAt"`;

async function findAllByUserId(userId) {
  const result = await pool.query(
    `SELECT ${SELECT_FIELDS} FROM todos WHERE user_id = $1 ORDER BY created_at DESC`,
    [userId]
  );
  return result.rows;
}

async function findOwnerById(id) {
  const result = await pool.query('SELECT user_id, completed FROM todos WHERE id = $1', [id]);
  return result.rows[0] || null;
}

async function create(userId, title, description, dueDate) {
  const result = await pool.query(
    `INSERT INTO todos (user_id, title, description, due_date)
     VALUES ($1, $2, $3, $4)
     RETURNING ${SELECT_FIELDS}`,
    [userId, title, description || null, dueDate || null]
  );
  return result.rows[0];
}

async function update(id, fields) {
  const sets = [];
  const vals = [];
  let idx = 1;

  if (fields.title !== undefined) { sets.push(`title = $${idx++}`); vals.push(fields.title); }
  if (fields.description !== undefined) { sets.push(`description = $${idx++}`); vals.push(fields.description); }
  if (fields.dueDate !== undefined) { sets.push(`due_date = $${idx++}`); vals.push(fields.dueDate || null); }

  vals.push(id);
  const result = await pool.query(
    `UPDATE todos SET ${sets.join(', ')} WHERE id = $${idx}
     RETURNING ${SELECT_FIELDS}`,
    vals
  );
  return result.rows[0];
}

async function toggleCompleted(id, newCompleted) {
  const result = await pool.query(
    `UPDATE todos SET completed = $1 WHERE id = $2
     RETURNING ${SELECT_FIELDS}`,
    [newCompleted, id]
  );
  return result.rows[0];
}

async function deleteById(id) {
  await pool.query('DELETE FROM todos WHERE id = $1', [id]);
}

module.exports = { findAllByUserId, findOwnerById, create, update, toggleCompleted, deleteById };
