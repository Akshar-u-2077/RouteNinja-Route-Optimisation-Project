import jwt from 'jsonwebtoken';

export function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.startsWith('Bearer ') ? authHeader.split(' ')[1] : null;

  if (!token) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Authentication token required' },
    });
  }

  const secret = process.env.JWT_SECRET || 'routeninja-dev-secret-change-in-prod';
  jwt.verify(token, secret, (err, payload) => {
    if (err || !payload?.userId) {
      return res.status(401).json({
        error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' },
      });
    }
    req.user = payload;
    next();
  });
}
