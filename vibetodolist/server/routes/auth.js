const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db/pool');

const router = express.Router();

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPassword(password) {
  return password.length >= 8 && /[a-zA-Z]/.test(password) && /[0-9]/.test(password);
}

// T-BE-02: POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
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

    const normalizedEmail = email.toLowerCase();
    const hashedPassword = await bcrypt.hash(password, 12);

    const result = await pool.query(
      'INSERT INTO users (email, password, name) VALUES ($1, $2, $3) RETURNING id, email, name',
      [normalizedEmail, hashedPassword, name]
    );

    res.status(201).json({ user: result.rows[0] });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: { code: 'EMAIL_DUPLICATE', message: '이미 등록된 이메일입니다' } });
    }
    console.error('회원가입 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// T-BE-03: POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
    }

    const normalizedEmail = email.toLowerCase();
    const result = await pool.query('SELECT id, email, name, password FROM users WHERE email = $1', [normalizedEmail]);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: { code: 'AUTH_FAILED', message: '이메일 또는 비밀번호가 일치하지 않습니다' } });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password.trim());

    if (!valid) {
      return res.status(401).json({ error: { code: 'AUTH_FAILED', message: '이메일 또는 비밀번호가 일치하지 않습니다' } });
    }

    const accessToken = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: '15m' });
    const refreshToken = jwt.sign({ userId: user.id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d' });

    res.status(200).json({ accessToken, refreshToken, user: { id: user.id, email: user.email, name: user.name } });
  } catch (err) {
    console.error('로그인 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

// POST /api/auth/refresh
router.post('/refresh', async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({ error: { code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다' } });
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: { code: 'TOKEN_EXPIRED', message: '인증이 만료되었습니다. 다시 로그인해주세요' } });
      }
      return res.status(401).json({ error: { code: 'TOKEN_INVALID', message: '유효하지 않은 인증 정보입니다' } });
    }

    // 사용자 존재 확인
    const result = await pool.query('SELECT id FROM users WHERE id = $1', [decoded.userId]);
    if (result.rows.length === 0) {
      return res.status(401).json({ error: { code: 'TOKEN_INVALID', message: '유효하지 않은 인증 정보입니다' } });
    }

    const accessToken = jwt.sign({ userId: decoded.userId }, process.env.JWT_SECRET, { expiresIn: '15m' });

    res.status(200).json({ accessToken });
  } catch (err) {
    console.error('토큰 갱신 에러:', err);
    res.status(500).json({ error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' } });
  }
});

module.exports = router;
