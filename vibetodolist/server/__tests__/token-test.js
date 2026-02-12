// supertest 없이 직접 http 요청으로 액세스/리프레시 토큰 테스트
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const http = require('http');
const jwt = require('jsonwebtoken');
const app = require('../index');
const { pool } = require('../db/pool');

let server;
const PORT = 3099;
let pass = 0, fail = 0;

function ok(name, cond) {
  if (cond) { pass++; console.log(`  PASS: ${name}`); }
  else { fail++; console.log(`  FAIL: ${name}`); }
}

function req(method, path, body, headers = {}) {
  return new Promise((resolve, reject) => {
    const opts = {
      hostname: '127.0.0.1',
      port: PORT,
      path,
      method,
      headers: { 'Content-Type': 'application/json', ...headers },
    };
    const r = http.request(opts, (res) => {
      let data = '';
      res.on('data', (c) => data += c);
      res.on('end', () => {
        try { resolve({ status: res.statusCode, body: JSON.parse(data || '{}') }); }
        catch { resolve({ status: res.statusCode, body: {} }); }
      });
    });
    r.on('error', reject);
    if (body) r.write(JSON.stringify(body));
    r.end();
  });
}

(async () => {
  // 서버 시작
  server = http.createServer(app);
  await new Promise((resolve) => server.listen(PORT, resolve));
  console.log(`테스트 서버 시작: ${PORT}`);

  // 정리
  await pool.query('DELETE FROM todos');
  await pool.query('DELETE FROM users');

  // 회원가입
  await req('POST', '/api/auth/register', { email: 'token@test.com', password: 'pass1234', name: '토큰테스트' });

  // === 로그인 → accessToken + refreshToken ===
  console.log('\n=== 로그인 토큰 구조 ===');
  let r = await req('POST', '/api/auth/login', { email: 'token@test.com', password: 'pass1234' });
  ok('로그인 200', r.status === 200);
  ok('accessToken 존재', !!r.body.accessToken);
  ok('refreshToken 존재', !!r.body.refreshToken);
  ok('user 정보 존재', !!r.body.user?.id);

  const accessToken = r.body.accessToken;
  const refreshToken = r.body.refreshToken;

  const aDec = jwt.decode(accessToken);
  const rDec = jwt.decode(refreshToken);
  ok('accessToken: userId 클레임', !!aDec.userId);
  ok('accessToken: 15분 만료 (900초)', aDec.exp - aDec.iat === 900);
  ok('refreshToken: userId 클레임', !!rDec.userId);
  ok('refreshToken: 7일 만료 (604800초)', rDec.exp - rDec.iat === 604800);

  // === accessToken으로 API 호출 ===
  console.log('\n=== accessToken API 호출 ===');
  r = await req('GET', '/api/todos', null, { Authorization: `Bearer ${accessToken}` });
  ok('accessToken → todos 조회 200', r.status === 200);

  // === refreshToken으로 새 accessToken 발급 ===
  console.log('\n=== Refresh Token 갱신 ===');
  r = await req('POST', '/api/auth/refresh', { refreshToken });
  ok('refresh → 200 + 새 accessToken', r.status === 200 && !!r.body.accessToken);

  const newAccessToken = r.body.accessToken;
  r = await req('GET', '/api/todos', null, { Authorization: `Bearer ${newAccessToken}` });
  ok('새 accessToken → API 호출 성공', r.status === 200);

  // === 에러 케이스 ===
  console.log('\n=== 에러 케이스 ===');
  r = await req('POST', '/api/auth/refresh', {});
  ok('refreshToken 누락 → 400', r.status === 400);

  r = await req('POST', '/api/auth/refresh', { refreshToken: 'invalid.token.here' });
  ok('변조 refreshToken → 401 TOKEN_INVALID', r.status === 401 && r.body.error?.code === 'TOKEN_INVALID');

  // 만료된 refreshToken
  const expiredRefresh = jwt.sign({ userId: aDec.userId }, process.env.JWT_REFRESH_SECRET, { expiresIn: '0s' });
  await new Promise(res => setTimeout(res, 1100));
  r = await req('POST', '/api/auth/refresh', { refreshToken: expiredRefresh });
  ok('만료 refreshToken → 401 TOKEN_EXPIRED', r.status === 401 && r.body.error?.code === 'TOKEN_EXPIRED');

  // accessToken으로 refresh 시도 (다른 secret → 실패)
  r = await req('POST', '/api/auth/refresh', { refreshToken: accessToken });
  ok('accessToken으로 refresh → 401', r.status === 401);

  // 만료된 accessToken → TOKEN_EXPIRED
  console.log('\n=== 만료된 accessToken ===');
  const expiredAccess = jwt.sign({ userId: aDec.userId }, process.env.JWT_SECRET, { expiresIn: '0s' });
  await new Promise(res => setTimeout(res, 1100));
  r = await req('GET', '/api/todos', null, { Authorization: `Bearer ${expiredAccess}` });
  ok('만료 accessToken → 401 TOKEN_EXPIRED', r.status === 401 && r.body.error?.code === 'TOKEN_EXPIRED');

  // 정리
  await pool.query('DELETE FROM todos');
  await pool.query('DELETE FROM users');
  await pool.end();
  server.close();

  console.log(`\n=============================`);
  console.log(`결과: ${pass} PASS / ${fail} FAIL (총 ${pass + fail})`);
  console.log(`=============================`);
  process.exit(fail > 0 ? 1 : 0);
})().catch(e => { console.error(e); pool.end(); if (server) server.close(); process.exit(1); });
