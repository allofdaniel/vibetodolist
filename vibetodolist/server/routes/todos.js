const express = require('express');
const { verifyToken } = require('../middleware/auth');
const { validateCreate, validateUpdate } = require('../validators/todo.validator');
const todoService = require('../services/todo.service');

const router = express.Router();
router.use(verifyToken);

const ERROR_MAP = {
  NOT_FOUND: [404, 'TODO_NOT_FOUND', '요청한 할일을 찾을 수 없습니다'],
  FORBIDDEN: [403, 'FORBIDDEN', '접근 권한이 없습니다'],
  NO_FIELDS: [400, 'INVALID_INPUT', '입력값이 올바르지 않습니다'],
};

function sendError(res, errorKey) {
  const [status, code, message] = ERROR_MAP[errorKey];
  return res.status(status).json({ error: { code, message } });
}

// GET /api/todos
router.get('/', async (req, res) => {
  try {
    const todos = await todoService.getAll(req.userId);
    res.status(200).json({ todos });
  } catch (err) {
    console.error('할일 목록 조회 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// POST /api/todos
router.post('/', validateCreate, async (req, res) => {
  try {
    const { title, description, dueDate } = req.body;
    const todo = await todoService.create(req.userId, title, description, dueDate);
    res.status(201).json({ todo });
  } catch (err) {
    console.error('할일 추가 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// PUT /api/todos/:id
router.put('/:id', validateUpdate, async (req, res) => {
  try {
    const { title, description, dueDate } = req.body;
    const result = await todoService.update(req.params.id, req.userId, { title, description, dueDate });

    if (result.error) return sendError(res, result.error);

    res.status(200).json({ todo: result.todo });
  } catch (err) {
    console.error('할일 수정 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// PATCH /api/todos/:id/complete
router.patch('/:id/complete', async (req, res) => {
  try {
    const result = await todoService.toggleComplete(req.params.id, req.userId);

    if (result.error) return sendError(res, result.error);

    res.status(200).json({ todo: result.todo });
  } catch (err) {
    console.error('할일 토글 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// DELETE /api/todos/:id
router.delete('/:id', async (req, res) => {
  try {
    const result = await todoService.remove(req.params.id, req.userId);

    if (result.error) return sendError(res, result.error);

    res.sendStatus(204);
  } catch (err) {
    console.error('할일 삭제 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

module.exports = router;
