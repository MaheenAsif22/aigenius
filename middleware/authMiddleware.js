const jwt = require('jsonwebtoken');

/**
 * Authentication middleware to verify short-lived access tokens
 */
function verifyAccessToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      status: "fail",
      message: "Access denied. No token provided."
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    req.currentUser = decoded;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        status: "fail",
        message: "Your session has expired. Please refresh your token."
      });
    }
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        status: "fail",
        message: "Malformed token. Access denied."
      });
    }
    // Pass other unexpected errors to the global error handler
    next(error);
  }
}

/**
 * Authorization middleware to restrict route access by user roles
 * @param {...String} allowedRoles - List of roles permitted to access the endpoint
 */
function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    // Safety check in case verifyAccessToken was not run first
    if (!req.currentUser || !req.currentUser.role) {
      return res.status(403).json({
        status: "fail",
        message: "Access forbidden. User authentication information is missing."
      });
    }

    if (!allowedRoles.includes(req.currentUser.role)) {
      return res.status(403).json({
        status: "fail",
        message: `Access forbidden. This endpoint requires one of these roles: ${allowedRoles.join(', ')}`
      });
    }

    next();
  };
}

module.exports = {
  verifyAccessToken,
  authorizeRoles
};
