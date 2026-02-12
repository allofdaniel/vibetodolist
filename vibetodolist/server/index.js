require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { connectDB } = require('./db/pool');
const authRoutes = require('./routes/auth');
const todosRoutes = require('./routes/todos');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cors({
  origin: process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : ['http://localhost:5173'],
  credentials: true,
}));

app.use('/api/auth', authRoutes);
app.use('/api/todos', todosRoutes);

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use((req, res) => {
  res.status(404).json({
    error: { code: 'NOT_FOUND', message: '요청한 리소스를 찾을 수 없습니다' },
  });
});

app.use((err, req, res, next) => {
  console.error('서버 에러:', err);
  res.status(500).json({
    error: { code: 'SERVER_ERROR', message: '서버 내부 오류가 발생했습니다' },
  });
});

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      app.listen(PORT, () => {
        console.log(`서버 실행 중: http://localhost:${PORT}`);
      });
    } catch (err) {
      console.error('서버 시작 실패:', err);
      process.exit(1);
    }
  })();
}

module.exports = app;
