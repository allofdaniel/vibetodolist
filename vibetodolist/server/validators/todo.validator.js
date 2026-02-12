function isValidDate(str) {
  return /^\d{4}-\d{2}-\d{2}$/.test(str) && !isNaN(Date.parse(str));
}

function validateCreate(req, res, next) {
  const { title, dueDate } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
  }
  if (title.length > 200) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
  }
  if (dueDate !== undefined && dueDate !== null && !isValidDate(dueDate)) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
  }

  next();
}

function validateUpdate(req, res, next) {
  const { title } = req.body;

  if (title !== undefined && (!title.trim() || title.length > 200)) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
  }

  next();
}

module.exports = { validateCreate, validateUpdate };
