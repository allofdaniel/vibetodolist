const request = require('supertest');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = require('../index');
const { pool } = require('../db/pool');

describe('T-BE-02: 회원가입 API (POST /api/auth/register)', () => {
  beforeEach(async () => {
    await pool.query('DELETE FROM todos');
    await pool.query('DELETE FROM users');
  });

  afterAll(async () => {
    await pool.query('DELETE FROM todos');
    await pool.query('DELETE FROM users');
    await pool.end();
  });

  // AC-01: 유효한 입력 → 201
  it('유효한 이메일/비밀번호/이름 입력 시 201 응답', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'password123', name: '홍길동' });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.id).toBeDefined();
    expect(res.body.user.email).toBe('test@example.com');
    expect(res.body.user.name).toBe('홍길동');
  });

  // AC-02: 응답에 password 미포함
  it('응답에 password 필드가 포함되지 않음', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'password123', name: '홍길동' });

    expect(res.body.user.password).toBeUndefined();
  });

  // AC-03: DB에 bcrypt 해시 저장
  it('DB에 비밀번호가 bcrypt 해시로 저장됨', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'password123', name: '홍길동' });

    const result = await pool.query('SELECT password FROM users WHERE email = $1', ['test@example.com']);
    expect(result.rows[0].password.trim()).toMatch(/^\$2[aby]\$/);
  });

  // AC-04: 이메일 대문자 → 소문자 정규화
  it('대문자 이메일 입력 시 소문자로 정규화', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'TEST@EXAMPLE.COM', password: 'password123', name: '홍길동' });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('test@example.com');
  });

  // AC-05: 중복 이메일 → 409
  it('중복 이메일 → 409 EMAIL_DUPLICATE', async () => {
    await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'password123', name: '홍길동' });

    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'password456', name: '김철수' });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_DUPLICATE');
  });

  // AC-06: 이메일 형식 오류 → 400
  it('이메일 형식 오류 → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'invalid-email', password: 'password123', name: '홍길동' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  // AC-07: 비밀번호 8자 미만 → 400
  it('비밀번호 8자 미만 → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'pass1', name: '홍길동' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  // AC-08: 비밀번호 영문만/숫자만 → 400
  it('비밀번호 영문만 → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'abcdefgh', name: '홍길동' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  it('비밀번호 숫자만 → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: '12345678', name: '홍길동' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  // AC-09: 이름 공백만 → 400
  it('이름 공백만 입력 → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'password123', name: '   ' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  // AC-10: 필수 필드 누락 → 400
  it('email 누락 → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ password: 'password123', name: '홍길동' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  it('password 누락 → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', name: '홍길동' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });

  it('name 누락 → 400 INVALID_INPUT', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ email: 'test@example.com', password: 'password123' });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_INPUT');
  });
});
