const express = require('express');
const { validateRegister, validateLogin, validateRefresh } = require('../validators/auth.validator');
const authService = require('../services/auth.service');

const router = express.Router();

const ERROR_MAP = {
  TOKEN_EXPIRED: [401, '인증이 만료되었습니다. 다시 로그인해주세요'],
  TOKEN_INVALID: [401, '유효하지 않은 인증 정보입니다'],
};

// POST /api/auth/register
router.post('/register', validateRegister, async (req, res) => {
  try {
    const { email, password, name } = req.body;
    const user = await authService.register(email, password, name);
    res.status(201).json({ user });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: { code: 'EMAIL_DUPLICATE', message: '이미 등록된 이메일입니다' } });
    }
    console.error('회원가입 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// POST /api/auth/login
router.post('/login', validateLogin, async (req, res) => {
  try {
    const { email, password } = req.body;
    const result = await authService.login(email, password);

    if (!result) {
      return res.status(401).json({ error: { code: 'AUTH_FAILED', message: '이메일 또는 비밀번호가 일치하지 않습니다' } });
    }

    res.status(200).json(result);
  } catch (err) {
    console.error('로그인 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// POST /api/auth/refresh
router.post('/refresh', validateRefresh, async (req, res) => {
  try {
    const result = await authService.refresh(req.body.refreshToken);

    if (result.error) {
      const [status, message] = ERROR_MAP[result.error];
      return res.status(status).json({ error: { code: result.error, message } });
    }

    res.status(200).json(result);
  } catch (err) {
    console.error('토큰 갱신 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

module.exports = router;
