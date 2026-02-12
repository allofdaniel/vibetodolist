function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPassword(password) {
  return password.length >= 8 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password);
}

function validateRegister(req, res, next) {
  const { email, password, name } = req.body;

  if (!email || !password || !name) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
  }
  if (!isValidEmail(email)) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
  }
  if (!isValidPassword(password)) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
  }
  if (!name.trim() || name.length > 50) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
  }

  next();
}

function validateLogin(req, res, next) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
  }

  next();
}

function validateRefresh(req, res, next) {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
  }

  next();
}

module.exports = { validateRegister, validateLogin, validateRefresh };
