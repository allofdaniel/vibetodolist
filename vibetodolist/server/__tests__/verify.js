require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../index');
const { pool } = require('../db/pool');

let pass = 0, fail = 0;
function ok(name, cond) {
  if (cond) { pass++; console.log(`  PASS: ${name}`); }
  else { fail++; console.log(`  FAIL: ${name}`); }
}

(async () => {
  await pool.query('DELETE FROM todos');
  await pool.query('DELETE FROM users');

  // === T-BE-02: 회원가입 ===
  console.log('\n=== T-BE-02: 회원가입 ===');
  let r = await request(app).post('/api/auth/register').send({ email: 'user@test.com', password: 'pass1234', name: '홍길동' });
  ok('AC-01: 201 응답', r.status === 201 && r.body.user.id);
  ok('AC-02: password 미포함', !r.body.user.password);
  let db = await pool.query("SELECT password FROM users WHERE email='user@test.com'");
  ok('AC-03: bcrypt 해시', db.rows[0].password.trim().startsWith('$2'));
  r = await request(app).post('/api/auth/register').send({ email: 'UP@TEST.COM', password: 'pass1234', name: 't' });
  ok('AC-04: 소문자 정규화', r.body.user.email === 'up@test.com');
  await pool.query("DELETE FROM users WHERE email='up@test.com'");
  r = await request(app).post('/api/auth/register').send({ email: 'user@test.com', password: 'pass1234', name: 'dup' });
  ok('AC-05: 중복 409', r.status === 409 && r.body.error.code === 'EMAIL_DUPLICATE');
  r = await request(app).post('/api/auth/register').send({ email: 'bad', password: 'pass1234', name: 'n' });
  ok('AC-06: 이메일형식 400', r.status === 400);
  r = await request(app).post('/api/auth/register').send({ email: 'x@t.com', password: 'p1', name: 'n' });
  ok('AC-07: 8자미만 400', r.status === 400);
  r = await request(app).post('/api/auth/register').send({ email: 'x@t.com', password: 'abcdefgh', name: 'n' });
  ok('AC-08: 영문만 400', r.status === 400);
  r = await request(app).post('/api/auth/register').send({ email: 'x@t.com', password: 'pass1234', name: '   ' });
  ok('AC-09: 공백이름 400', r.status === 400);
  r = await request(app).post('/api/auth/register').send({ email: 'x@t.com' });
  ok('AC-10: 필드누락 400', r.status === 400);

  // === T-BE-03: 로그인 ===
  console.log('\n=== T-BE-03: 로그인 ===');
  r = await request(app).post('/api/auth/login').send({ email: 'user@test.com', password: 'pass1234' });
  ok('AC-11: 200 + accessToken + refreshToken', r.status === 200 && r.body.accessToken && r.body.refreshToken);
  const token = r.body.accessToken;
  const refreshToken = r.body.refreshToken;
  const userId = r.body.user.id;
  const decoded = jwt.decode(token);
  ok('AC-12: userId 클레임', decoded.userId === userId);
  ok('AC-13: 15분 만료', decoded.exp - decoded.iat === 900);
  const rDecoded = jwt.decode(refreshToken);
  ok('AC-13b: refreshToken 7일', rDecoded.exp - rDecoded.iat === 604800);
  r = await request(app).post('/api/auth/login').send({ email: 'no@test.com', password: 'pass1234' });
  ok('AC-14: 미등록 401', r.status === 401 && r.body.error.code === 'AUTH_FAILED');
  r = await request(app).post('/api/auth/login').send({ email: 'user@test.com', password: 'wrong123' });
  ok('AC-15: 비밀번호불일치 401', r.status === 401 && r.body.error.code === 'AUTH_FAILED');
  r = await request(app).post('/api/auth/login').send({ email: 'USER@TEST.COM', password: 'pass1234' });
  ok('AC-16: 대소문자무관', r.status === 200);

  // === T-BE-04: JWT 미들웨어 ===
  console.log('\n=== T-BE-04: JWT 미들웨어 ===');
  r = await request(app).get('/api/todos');
  ok('AC-49: 헤더없음 401', r.status === 401);
  const expired = jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '0s' });
  await new Promise(r => setTimeout(r, 1100));
  r = await request(app).get('/api/todos').set('Authorization', `Bearer ${expired}`);
  ok('AC-50: 만료 TOKEN_EXPIRED', r.status === 401 && r.body.error.code === 'TOKEN_EXPIRED');
  r = await request(app).get('/api/todos').set('Authorization', 'Bearer badtoken');
  ok('AC-51: 변조 TOKEN_INVALID', r.status === 401 && r.body.error.code === 'TOKEN_INVALID');
  r = await request(app).get('/api/todos').set('Authorization', `Bearer ${token}`);
  ok('AC-52: 유효 200', r.status === 200);
  r = await request(app).post('/api/auth/login').send({ email: 'user@test.com', password: 'pass1234' });
  ok('AC-53: auth경로 미적용', r.status === 200);

  // === T-BE-05: 할일 추가 ===
  console.log('\n=== T-BE-05: 할일 추가 ===');
  r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: '테스트' });
  ok('AC-20: title만 201', r.status === 201);
  const todoId = r.body.todo.id;
  r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: 'f', description: '설명', dueDate: '2026-12-31' });
  ok('AC-21: 전체필드 201', r.status === 201 && r.body.todo.dueDate === '2026-12-31');
  r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: 'c' });
  ok('AC-22: completed=false', r.body.todo.completed === false);
  ok('AC-23: userId 일치', r.body.todo.userId === userId);
  r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({});
  ok('AC-24: title누락 400', r.status === 400);
  r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: '   ' });
  ok('AC-25: 공백title 400', r.status === 400);
  r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: 'a'.repeat(201) });
  ok('AC-26: 201자 400', r.status === 400);
  r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: 't', dueDate: '2025-13-01' });
  ok('AC-27: 잘못된날짜 400', r.status === 400);
  r = await request(app).post('/api/todos').send({ title: 't' });
  ok('AC-28: 미인증 401', r.status === 401);

  // === T-BE-06: 할일 목록 조회 ===
  console.log('\n=== T-BE-06: 할일 목록 조회 ===');
  // 다른 사용자
  await request(app).post('/api/auth/register').send({ email: 'other@test.com', password: 'pass1234', name: '타인' });
  const ol = await request(app).post('/api/auth/login').send({ email: 'other@test.com', password: 'pass1234' });
  const otherToken = ol.body.accessToken;
  await request(app).post('/api/todos').set('Authorization', `Bearer ${otherToken}`).send({ title: '타인할일' });

  r = await request(app).get('/api/todos').set('Authorization', `Bearer ${token}`);
  ok('AC-29: 본인만 반환', r.body.todos.every(t => t.userId === userId));
  await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: '기한초과', dueDate: '2020-01-01' });
  r = await request(app).get('/api/todos').set('Authorization', `Bearer ${token}`);
  const overdue = r.body.todos.find(t => t.title === '기한초과');
  ok('AC-30: 기한초과 isOverdue', overdue && overdue.isOverdue === true);
  ok('AC-31: 완료포함', r.body.todos.length > 0);
  await request(app).post('/api/auth/register').send({ email: 'empty@test.com', password: 'pass1234', name: 'e' });
  const el = await request(app).post('/api/auth/login').send({ email: 'empty@test.com', password: 'pass1234' });
  r = await request(app).get('/api/todos').set('Authorization', `Bearer ${el.body.accessToken}`);
  ok('AC-32: 빈배열', JSON.stringify(r.body.todos) === '[]');
  r = await request(app).get('/api/todos');
  ok('AC-33: 미인증 401', r.status === 401);

  // === T-BE-07: 할일 수정 ===
  console.log('\n=== T-BE-07: 할일 수정 ===');
  r = await request(app).put(`/api/todos/${todoId}`).set('Authorization', `Bearer ${token}`).send({ title: '수정됨' });
  ok('AC-34: title수정 200', r.status === 200 && r.body.todo.title === '수정됨');
  r = await request(app).put(`/api/todos/${todoId}`).set('Authorization', `Bearer ${token}`).send({ description: '새', dueDate: '2026-06-01' });
  ok('AC-35: 복수필드 200', r.status === 200 && r.body.todo.description === '새');
  const bef = await pool.query('SELECT updated_at FROM todos WHERE id=$1', [todoId]);
  await new Promise(res => setTimeout(res, 50));
  await request(app).put(`/api/todos/${todoId}`).set('Authorization', `Bearer ${token}`).send({ title: '갱신' });
  const aft = await pool.query('SELECT updated_at FROM todos WHERE id=$1', [todoId]);
  ok('AC-36: updatedAt 갱신', new Date(aft.rows[0].updated_at) > new Date(bef.rows[0].updated_at));
  r = await request(app).put(`/api/todos/${todoId}`).set('Authorization', `Bearer ${otherToken}`).send({ title: 'x' });
  ok('AC-37: 타인 403', r.status === 403);
  r = await request(app).put('/api/todos/00000000-0000-0000-0000-000000000000').set('Authorization', `Bearer ${token}`).send({ title: 'x' });
  ok('AC-38: 없는할일 404', r.status === 404);
  r = await request(app).put(`/api/todos/${todoId}`).set('Authorization', `Bearer ${token}`).send({ title: '   ' });
  ok('AC-39: 공백title 400', r.status === 400);

  // === T-BE-08: 완료 토글 ===
  console.log('\n=== T-BE-08: 완료 토글 ===');
  r = await request(app).patch(`/api/todos/${todoId}/complete`).set('Authorization', `Bearer ${token}`);
  ok('AC-40: false→true', r.status === 200 && r.body.todo.completed === true);
  r = await request(app).patch(`/api/todos/${todoId}/complete`).set('Authorization', `Bearer ${token}`);
  ok('AC-41: true→false', r.body.todo.completed === false);
  const bef2 = await pool.query('SELECT updated_at FROM todos WHERE id=$1', [todoId]);
  await new Promise(res => setTimeout(res, 50));
  await request(app).patch(`/api/todos/${todoId}/complete`).set('Authorization', `Bearer ${token}`);
  const aft2 = await pool.query('SELECT updated_at FROM todos WHERE id=$1', [todoId]);
  ok('AC-42: updatedAt 갱신', new Date(aft2.rows[0].updated_at) > new Date(bef2.rows[0].updated_at));
  r = await request(app).patch(`/api/todos/${todoId}/complete`).set('Authorization', `Bearer ${otherToken}`);
  ok('AC-43: 타인 403', r.status === 403);

  // === T-BE-09: 삭제 ===
  console.log('\n=== T-BE-09: 삭제 ===');
  r = await request(app).post('/api/todos').set('Authorization', `Bearer ${token}`).send({ title: '삭제용' });
  const delId = r.body.todo.id;
  r = await request(app).delete(`/api/todos/${delId}`).set('Authorization', `Bearer ${token}`);
  ok('AC-44: 삭제 204', r.status === 204);
  r = await request(app).get('/api/todos').set('Authorization', `Bearer ${token}`);
  ok('AC-45: 목록미포함', !r.body.todos.find(t => t.id === delId));
  r = await request(app).delete(`/api/todos/${todoId}`).set('Authorization', `Bearer ${otherToken}`);
  ok('AC-46: 타인 403', r.status === 403);
  r = await request(app).delete('/api/todos/00000000-0000-0000-0000-000000000000').set('Authorization', `Bearer ${token}`);
  ok('AC-47: 없는할일 404', r.status === 404);
  r = await request(app).delete(`/api/todos/${delId}`).set('Authorization', `Bearer ${token}`);
  ok('AC-48: 이미삭제 404', r.status === 404);

  // === Refresh Token ===
  console.log('\n=== Refresh Token ===');
  r = await request(app).post('/api/auth/refresh').send({ refreshToken });
  ok('RT-01: 유효한 refreshToken → 200 + 새 accessToken', r.status === 200 && r.body.accessToken);
  // 새 accessToken으로 API 호출
  r = await request(app).get('/api/todos').set('Authorization', `Bearer ${r.body.accessToken}`);
  ok('RT-02: 새 accessToken으로 API 호출 성공', r.status === 200);
  // refreshToken 누락
  r = await request(app).post('/api/auth/refresh').send({});
  ok('RT-03: refreshToken 누락 → 400', r.status === 400);
  // 변조된 refreshToken
  r = await request(app).post('/api/auth/refresh').send({ refreshToken: 'invalid.token.here' });
  ok('RT-04: 변조 refreshToken → 401', r.status === 401 && r.body.error.code === 'TOKEN_INVALID');
  // 만료된 refreshToken
  const expiredRefresh = jwt.sign({ userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: '0s' });
  await new Promise(res => setTimeout(res, 1100));
  r = await request(app).post('/api/auth/refresh').send({ refreshToken: expiredRefresh });
  ok('RT-05: 만료 refreshToken → 401 TOKEN_EXPIRED', r.status === 401 && r.body.error.code === 'TOKEN_EXPIRED');
  // accessToken으로 refresh 시도 (다른 secret이므로 실패)
  r = await request(app).post('/api/auth/refresh').send({ refreshToken: token });
  ok('RT-06: accessToken으로 refresh 시도 → 401', r.status === 401);

  // 정리
  await pool.query('DELETE FROM todos');
  await pool.query('DELETE FROM users');
  await pool.end();

  console.log(`\n=============================`);
  console.log(`결과: ${pass} PASS / ${fail} FAIL (총 ${pass + fail})`);
  console.log(`=============================`);
  process.exit(fail > 0 ? 1 : 0);
})().catch(e => { console.error(e); pool.end(); process.exit(1); });
