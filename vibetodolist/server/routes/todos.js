const express = require('express');
const { pool } = require('../db/pool');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();
router.use(verifyToken);

function isValidDate(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(str) && !isNaN(Date.parse(str));
}

// T-BE-06: GET /api/todos
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT id, user_id AS "userId", title, description, due_date AS "dueDate",
              completed, created_at AS "createdAt", updated_at AS "updatedAt"
       FROM todos WHERE user_id = $1 ORDER BY created_at DESC`,
      [req.userId]
    );

    const today = new Date().toISOString().split('T')[0];
    const todos = result.rows.map(t => ({
      ...t,
      dueDate: t.dueDate || null,
      isOverdue: t.dueDate && t.dueDate < today && !t.completed,
    }));

    res.status(200).json({ todos });
  } catch (err) {
    console.error('할일 목록 조회 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// T-BE-05: POST /api/todos
router.post('/', async (req, res) => {
  try {
    const { title, description, dueDate } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
    }
    if (title.length > 200) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
    }
    if (dueDate !== undefined && dueDate !== null && !isValidDate(dueDate)) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
    }

    const result = await pool.query(
      `INSERT INTO todos (user_id, title, description, due_date)
       VALUES ($1, $2, $3, $4)
       RETURNING id, user_id AS "userId", title, description, due_date AS "dueDate",
                 completed, created_at AS "createdAt", updated_at AS "updatedAt"`,
      [req.userId, title.trim(), description || null, dueDate || null]
    );

    const todo = result.rows[0];
    const today = new Date().toISOString().split('T')[0];
    todo.dueDate = todo.dueDate || null;
    todo.isOverdue = todo.dueDate && todo.dueDate < today && !todo.completed;

    res.status(201).json({ todo });
  } catch (err) {
    console.error('할일 추가 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// T-BE-07: PUT /api/todos/:id
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { title, description, dueDate } = req.body;

    const existing = await pool.query('SELECT user_id FROM todos WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: { code: 'TODO_NOT_FOUND', message: '요청한 할일을 찾을 수 없습니다' } });
    }
    if (existing.rows[0].user_id !== req.userId) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: '접근 권한이 없습니다' } });
    }

    if (title !== undefined && (!title.trim() || title.length > 200)) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
    }

    const sets = [];
    const vals = [];
    let idx = 1;

    if (title !== undefined) { sets.push(`title = $${idx++}`); vals.push(title.trim()); }
    if (description !== undefined) { sets.push(`description = $${idx++}`); vals.push(description); }
    if (dueDate !== undefined) { sets.push(`due_date = $${idx++}`); vals.push(dueDate || null); }

    if (sets.length === 0) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
    }

    vals.push(id);
    const result = await pool.query(
      `UPDATE todos SET ${sets.join(', ')} WHERE id = $${idx}
       RETURNING id, user_id AS "userId", title, description, due_date AS "dueDate",
                 completed, created_at AS "createdAt", updated_at AS "updatedAt"`,
      vals
    );

    const todo = result.rows[0];
    const today = new Date().toISOString().split('T')[0];
    todo.dueDate = todo.dueDate || null;
    todo.isOverdue = todo.dueDate && todo.dueDate < today && !todo.completed;

    res.status(200).json({ todo });
  } catch (err) {
    console.error('할일 수정 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// T-BE-08: PATCH /api/todos/:id/complete
router.patch('/:id/complete', async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await pool.query('SELECT user_id, completed FROM todos WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: { code: 'TODO_NOT_FOUND', message: '요청한 할일을 찾을 수 없습니다' } });
    }
    if (existing.rows[0].user_id !== req.userId) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: '접근 권한이 없습니다' } });
    }

    const newCompleted = !existing.rows[0].completed;
    const result = await pool.query(
      `UPDATE todos SET completed = $1 WHERE id = $2
       RETURNING id, user_id AS "userId", title, description, due_date AS "dueDate",
                 completed, created_at AS "createdAt", updated_at AS "updatedAt"`,
      [newCompleted, id]
    );

    const todo = result.rows[0];
    const today = new Date().toISOString().split('T')[0];
    todo.dueDate = todo.dueDate || null;
    todo.isOverdue = todo.dueDate && todo.dueDate < today && !todo.completed;

    res.status(200).json({ todo });
  } catch (err) {
    console.error('할일 토글 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// T-BE-09: DELETE /api/todos/:id
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;

    const existing = await pool.query('SELECT user_id FROM todos WHERE id = $1', [id]);
    if (existing.rows.length === 0) {
      return res.status(404).json({ error: { code: 'TODO_NOT_FOUND', message: '요청한 할일을 찾을 수 없습니다' } });
    }
    if (existing.rows[0].user_id !== req.userId) {
      return res.status(403).json({ error: { code: 'FORBIDDEN', message: '접근 권한이 없습니다' } });
    }

    await pool.query('DELETE FROM todos WHERE id = $1', [id]);
    res.sendStatus(204);
  } catch (err) {
    console.error('할일 삭제 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

module.exports = router;
