const jwt = require('jsonwebtoken');

function verifyToken(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({
      error: { code: 'TOKEN_INVALID', message: '유효하지 않은 인증 정보입니다' },
    });
  }

  const token = header.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: { code: 'TOKEN_EXPIRED', message: '인증이 만료되었습니다. 다시 로그인해주세요' },
      });
    }
    return res.status(401).json({
      error: { code: 'TOKEN_INVALID', message: '유효하지 않은 인증 정보입니다' },
    });
  }
}

module.exports = { verifyToken };
