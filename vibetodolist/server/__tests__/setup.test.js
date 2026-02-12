const request = require('supertest');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const app = require('../index');
const { pool } = require('../db/pool');

describe('T-BE-01: Express 프로젝트 초기 설정', () => {
  afterAll(async () => {
    await pool.end();
  });

  describe('서버 기동', () => {
    it('GET /health → 200 { status: "ok" }', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok' });
    });
  });

  describe('DB 연결', () => {
    it('pool.query("SELECT 1") 성공', async () => {
      const result = await pool.query('SELECT 1');
      expect(result.rows).toBeDefined();
      expect(result.rows.length).toBe(1);
    });
  });

  describe('CORS 설정', () => {
    it('Origin: http://localhost:5173 → Access-Control-Allow-Origin 포함', async () => {
      const res = await request(app)
        .get('/health')
        .set('Origin', 'http://localhost:5173');
      expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    });
  });

  describe('404 처리', () => {
    it('존재하지 않는 경로 → 404 + error 객체', async () => {
      const res = await request(app).get('/nonexistent');
      expect(res.status).toBe(404);
      expect(res.body.error).toBeDefined();
      expect(res.body.error.code).toBeDefined();
    });
  });

  describe('라우트 마운트', () => {
    it('POST /api/auth/register → 501 (스텁)', async () => {
      const res = await request(app).post('/api/auth/register').send({});
      expect(res.status).toBe(501);
    });

    it('POST /api/auth/login → 501 (스텁)', async () => {
      const res = await request(app).post('/api/auth/login').send({});
      expect(res.status).toBe(501);
    });

    it('GET /api/todos → 401 (인증 필요)', async () => {
      const res = await request(app).get('/api/todos');
      expect(res.status).toBe(401);
    });
  });
});
