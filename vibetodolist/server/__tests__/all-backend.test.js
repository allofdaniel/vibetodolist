const request = require('supertest');
const path = require('path');
const jwt = require('jsonwebtoken');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });
const app = require('../index');
const { pool } = require('../db/pool');

let token, userId, otherToken, otherUserId, todoId;

beforeAll(async () => {
  await pool.query('DELETE FROM todos');
  await pool.query('DELETE FROM users');
});
afterAll(async () => {
  await pool.query('DELETE FROM todos');
  await pool.query('DELETE FROM users');
  await pool.end();
});

// ===== T-BE-02: 회원가입 =====
describe('T-BE-02: 회원가입', () => {
  it('AC-01: 유효한 입력 → 201 + user 반환', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'user@test.com', password: 'pass1234', name: '홍길동' });
    expect(r.status).toBe(201);
    expect(r.body.user.id).toBeDefined();
    expect(r.body.user.email).toBe('user@test.com');
  });
  it('AC-02: password 미포함', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'ac02@test.com', password: 'pass1234', name: 'test' });
    expect(r.body.user.password).toBeUndefined();
    await pool.query("DELETE FROM users WHERE email='ac02@test.com'");
  });
  it('AC-03: bcrypt 해시 저장', async () => {
    const db = await pool.query("SELECT password FROM users WHERE email='user@test.com'");
    expect(db.rows[0].password.trim()).toMatch(/^\$2[aby]\$/);
  });
  it('AC-04: 대문자 이메일 → 소문자 정규화', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'UPPER@TEST.COM', password: 'pass1234', name: 'test' });
    expect(r.body.user.email).toBe('upper@test.com');
    await pool.query("DELETE FROM users WHERE email='upper@test.com'");
  });
  it('AC-05: 중복 이메일 → 409', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'user@test.com', password: 'pass1234', name: 'dup' });
    expect(r.status).toBe(409);
    expect(r.body.error.code).toBe('EMAIL_DUPLICATE');
  });
  it('AC-06: 이메일 형식 오류 → 400', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'bad', password: 'pass1234', name: 'n' });
    expect(r.status).toBe(400);
  });
  it('AC-07: 비밀번호 8자 미만 → 400', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'x@t.com', password: 'p1', name: 'n' });
    expect(r.status).toBe(400);
  });
  it('AC-08: 비밀번호 영문만 → 400', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'x@t.com', password: 'abcdefgh', name: 'n' });
    expect(r.status).toBe(400);
  });
  it('AC-09: 이름 공백만 → 400', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'x@t.com', password: 'pass1234', name: '   ' });
    expect(r.status).toBe(400);
  });
  it('AC-10: 필수 필드 누락 → 400', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'x@t.com' });
    expect(r.status).toBe(400);
  });
});

// ===== T-BE-03: 로그인 =====
describe('T-BE-03: 로그인', () => {
  it('AC-11: 올바른 인증 → 200 + token + user', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'user@test.com', password: 'pass1234' });
    expect(r.status).toBe(200);
    expect(r.body.accessToken).toBeDefined();
    expect(r.body.refreshToken).toBeDefined();
    expect(r.body.user.id).toBeDefined();
    token = r.body.accessToken;
    userId = r.body.user.id;
  });
  it('AC-12: JWT에 userId 포함', () => {
    const decoded = jwt.decode(token);
    expect(decoded.userId).toBe(userId);
  });
  it('AC-13: JWT 유효기간 15분', () => {
    const decoded = jwt.decode(token);
    expect(decoded.exp - decoded.iat).toBe(900);
  });
  it('AC-14: 미등록 이메일 → 401', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'no@test.com', password: 'pass1234' });
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe('AUTH_FAILED');
  });
  it('AC-15: 비밀번호 불일치 → 401 (AC-14와 동일 메시지)', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'user@test.com', password: 'wrong123' });
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe('AUTH_FAILED');
  });
  it('AC-16: 대소문자 무관 로그인', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'USER@TEST.COM', password: 'pass1234' });
    expect(r.status).toBe(200);
  });
});

// ===== T-BE-04: JWT 미들웨어 =====
describe('T-BE-04: JWT 미들웨어', () => {
  it('AC-49: Authorization 없이 → 401', async () => {
    const r = await request(app).get('/api/todos');
    expect(r.status).toBe(401);
  });
  it('AC-50: 만료된 토큰 → 401 TOKEN_EXPIRED', async () => {
    const expired = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '0s' });
    await new Promise(r => setTimeout(r, 1000));
    const r2 = await request(app).get('/api/todos').set('Authorization', `Bearer ${expired}`);
    expect(r2.status).toBe(401);
    expect(r2.body.error.code).toBe('TOKEN_EXPIRED');
  });
  it('AC-51: 변조된 토큰 → 401 TOKEN_INVALID', async () => {
    const r = await request(app).get('/api/todos').set('Authorization', 'Bearer invalidtoken');
    expect(r.status).toBe(401);
    expect(r.body.error.code).toBe('TOKEN_INVALID');
  });
  it('AC-52: 유효한 토큰 → 정상 응답', async () => {
    const r = await request(app).get('/api/todos').set('Authorization', `Bearer ${token}`);
    expect(r.status).toBe(200);
  });
  it('AC-53: /api/auth/* 미적용', async () => {
    const r = await request(app).post('/api/auth/login').send({ email: 'user@test.com', password: 'pass1234' });
    expect(r.status).toBe(200);
  });
});

// ===== T-BE-05: 할일 추가 =====
describe('T-BE-05: 할일 추가', () => {
  it('AC-20: title만 → 201', async () => {
    const r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: '테스트' });
    expect(r.status).toBe(201);
    expect(r.body.todo.title).toBe('테스트');
    todoId = r.body.todo.id;
  });
  it('AC-21: 전체 필드 → 201', async () => {
    const r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`)
      .send({ title: '전체', description: '설명', dueDate: '2026-12-31' });
    expect(r.status).toBe(201);
    expect(r.body.todo.dueDate).toBe('2026-12-31');
  });
  it('AC-22: completed = false', async () => {
    const r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: 'c' });
    expect(r.body.todo.completed).toBe(false);
  });
  it('AC-23: userId 일치', async () => {
    const r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: 'u' });
    expect(r.body.todo.userId).toBe(userId);
  });
  it('AC-24: title 누락 → 400', async () => {
    const r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({});
    expect(r.status).toBe(400);
  });
  it('AC-25: title 공백만 → 400', async () => {
    const r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: '   ' });
    expect(r.status).toBe(400);
  });
  it('AC-26: title 201자 → 400', async () => {
    const r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: 'a'.repeat(201) });
    expect(r.status).toBe(400);
  });
  it('AC-27: dueDate 잘못된 형식 → 400', async () => {
    const r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: 't', dueDate: '2025-13-01' });
    expect(r.status).toBe(400);
  });
  it('AC-28: 미인증 → 401', async () => {
    const r = await request(app).post('/api/todos').send({ title: 't' });
    expect(r.status).toBe(401);
  });
});

// ===== T-BE-06: 할일 목록 조회 =====
describe('T-BE-06: 할일 목록 조회', () => {
  beforeAll(async () => {
    // 다른 사용자 생성
    const r = await request(app).post('/api/auth/register').send({ email: 'other@test.com', password: 'pass1234', name: '타인' });
    otherUserId = r.body.user.id;
    const lr = await request(app).post('/api/auth/login').send({ email: 'other@test.com', password: 'pass1234' });
    otherToken = lr.body.accessToken;
    await request(app).post('/api/todos').set('Authorization', `Bearer ${otherToken}`).send({ title: '타인할일' });
  });
  it('AC-29: 본인 할일만 반환', async () => {
    const r = await request(app).get('/api/todos').set('Authorization', `Bearer ${token}`);
    expect(r.body.todos.every(t => t.userId === userId)).toBe(true);
  });
  it('AC-30: 기한초과 할일 구분 정보', async () => {
    await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`)
      .send({ title: '기한초과', dueDate: '2020-01-01' });
    const r = await request(app).get('/api/todos').set('Authorization', `Bearer ${token}`);
    const overdue = r.body.todos.find(t => t.title === '기한초과');
    expect(overdue.isOverdue).toBe(true);
  });
  it('AC-31: 완료된 할일도 포함', async () => {
    const r = await request(app).get('/api/todos').set('Authorization', `Bearer ${token}`);
    expect(r.body.todos.length).toBeGreaterThan(0);
  });
  it('AC-32: 빈 목록 → 빈 배열', async () => {
    const r = await request(app).get('/api/todos').set('Authorization', `Bearer ${otherToken}`);
    // otherToken has at least one todo, so test with a fresh user
    const fr = await request(app).post('/api/auth/register').send({ email: 'fresh@test.com', password: 'pass1234', name: 'f' });
    const fl = await request(app).post('/api/auth/login').send({ email: 'fresh@test.com', password: 'pass1234' });
    const r2 = await request(app).get('/api/todos').set('Authorization', `Bearer ${fl.body.accessToken}`);
    expect(r2.body.todos).toEqual([]);
  });
  it('AC-33: 미인증 → 401', async () => {
    const r = await request(app).get('/api/todos');
    expect(r.status).toBe(401);
  });
});

// ===== T-BE-07: 할일 수정 =====
describe('T-BE-07: 할일 수정', () => {
  it('AC-34: title만 수정 → 200', async () => {
    const r = await request(app).put(`/api/todos/${todoId}`).set('Authorization', `Bearer ${token}`).send({ title: '수정됨' });
    expect(r.status).toBe(200);
    expect(r.body.todo.title).toBe('수정됨');
  });
  it('AC-35: description + dueDate 동시 수정', async () => {
    const r = await request(app).put(`/api/todos/${todoId}`).set('Authorization', `Bearer ${token}`)
      .send({ description: '새설명', dueDate: '2026-06-01' });
    expect(r.status).toBe(200);
    expect(r.body.todo.description).toBe('새설명');
  });
  it('AC-36: updatedAt 갱신', async () => {
    const before = await pool.query('SELECT updated_at FROM todos WHERE id = $1', [todoId]);
    await new Promise(r => setTimeout(r, 50));
    await request(app).put(`/api/todos/${todoId}`).set('Authorization', `Bearer ${token}`).send({ title: '갱신' });
    const after = await pool.query('SELECT updated_at FROM todos WHERE id = $1', [todoId]);
    expect(new Date(after.rows[0].updated_at).getTime()).toBeGreaterThan(new Date(before.rows[0].updated_at).getTime());
  });
  it('AC-37: 타인 할일 → 403', async () => {
    const r = await request(app).put(`/api/todos/${todoId}`).set('Authorization', `Bearer ${otherToken}`).send({ title: 'x' });
    expect(r.status).toBe(403);
  });
  it('AC-38: 없는 할일 → 404', async () => {
    const r = await request(app).put('/api/todos/00000000-0000-0000-0000-000000000000').set('Authorization', `Bearer ${token}`).send({ title: 'x' });
    expect(r.status).toBe(404);
  });
  it('AC-39: title 공백만 → 400', async () => {
    const r = await request(app).put(`/api/todos/${todoId}`).set('Authorization', `Bearer ${token}`).send({ title: '   ' });
    expect(r.status).toBe(400);
  });
});

// ===== T-BE-08: 완료 토글 =====
describe('T-BE-08: 완료 토글', () => {
  it('AC-40: false → true', async () => {
    const r = await request(app).patch(`/api/todos/${todoId}/complete`).set('Authorization', `Bearer ${token}`);
    expect(r.status).toBe(200);
    expect(r.body.todo.completed).toBe(true);
  });
  it('AC-41: true → false', async () => {
    const r = await request(app).patch(`/api/todos/${todoId}/complete`).set('Authorization', `Bearer ${token}`);
    expect(r.body.todo.completed).toBe(false);
  });
  it('AC-42: updatedAt 갱신', async () => {
    const before = await pool.query('SELECT updated_at FROM todos WHERE id = $1', [todoId]);
    await new Promise(r => setTimeout(r, 50));
    await request(app).patch(`/api/todos/${todoId}/complete`).set('Authorization', `Bearer ${token}`);
    const after = await pool.query('SELECT updated_at FROM todos WHERE id = $1', [todoId]);
    expect(new Date(after.rows[0].updated_at).getTime()).toBeGreaterThan(new Date(before.rows[0].updated_at).getTime());
  });
  it('AC-43: 타인 할일 → 403', async () => {
    const r = await request(app).patch(`/api/todos/${todoId}/complete`).set('Authorization', `Bearer ${otherToken}`);
    expect(r.status).toBe(403);
  });
});

// ===== T-BE-09: 삭제 =====
describe('T-BE-09: 삭제', () => {
  let delId;
  beforeAll(async () => {
    const r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: '삭제용' });
    delId = r.body.todo.id;
  });
  it('AC-44: 본인 할일 삭제 → 204', async () => {
    const r = await request(app).delete(`/api/todos/${delId}`).set('Authorization', `Bearer ${token}`);
    expect(r.status).toBe(204);
  });
  it('AC-45: 삭제 후 목록 미포함', async () => {
    const r = await request(app).get('/api/todos').set('Authorization', `Bearer ${token}`);
    expect(r.body.todos.find(t => t.id === delId)).toBeUndefined();
  });
  it('AC-46: 타인 할일 → 403', async () => {
    const r = await request(app).delete(`/api/todos/${todoId}`).set('Authorization', `Bearer ${otherToken}`);
    expect(r.status).toBe(403);
  });
  it('AC-47: 없는 할일 → 404', async () => {
    const r = await request(app).delete('/api/todos/00000000-0000-0000-0000-000000000000').set('Authorization', `Bearer ${token}`);
    expect(r.status).toBe(404);
  });
  it('AC-48: 이미 삭제된 할일 → 404', async () => {
    const r = await request(app).delete(`/api/todos/${delId}`).set('Authorization', `Bearer ${token}`);
    expect(r.status).toBe(404);
  });
});
