const { Pool, types } = require('pg');

// DATE 타입(OID 1082)을 문자열로 반환 (타임존 변환 방지)
types.setTypeParser(1082, val => val);

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  console.error('DB 연결 에러:', err);
});

async function connectDB() {
  const result = await pool.query('SELECT NOW()');
  console.log('DB 연결 성공:', result.rows[0].now);
}

module.exports = { pool, connectDB };
