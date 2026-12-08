const jwt = require('jsonwebtoken');

function authGuard(req, res, next) {
  const authorization = req.headers.authorization || '';
  const [scheme, token] = authorization.split(' ');

  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token is missing'
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = {
      id: decoded.id,
      role: decoded.role
    };
    return next();
  } catch (_error) {
    return res.status(401).json({
      success: false,
      message: 'Authentication token is invalid or expired'
    });
  }
}

module.exports = authGuard;
