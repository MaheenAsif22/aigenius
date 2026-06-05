const jwt = require('jsonwebtoken');
const { refreshTokenStore } = require('../config/database');

/**
 * Creates a short-lived Access Token
 * @param {Object} userPayload - { id, email, role }
 * @returns {String} Signed JWT
 */
function createAccessToken(userPayload) {
  const payload = {
    id: userPayload.id,
    email: userPayload.email,
    role: userPayload.role
  };
  return jwt.sign(payload, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRY || '15m'
  });
}

/**
 * Creates a long-lived Refresh Token and registers it in the whitelist
 * @param {Object} userPayload - { id, email, role }
 * @returns {String} Signed JWT
 */
function createRefreshToken(userPayload) {
  const payload = {
    id: userPayload.id,
    email: userPayload.email,
    role: userPayload.role
  };
  const token = jwt.sign(payload, process.env.REFRESH_TOKEN_SECRET, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRY || '7d'
  });
  
  // Immediately add to the whitelist
  refreshTokenStore.add(token);
  
  return token;
}

/**
 * Attaches the refresh token to the response object as an HTTP-only cookie
 * @param {Object} res - Express response object
 * @param {String} token - Refresh token string
 */
function attachRefreshCookie(res, token) {
  res.cookie('nv_refresh_token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds
  });
}

module.exports = {
  createAccessToken,
  createRefreshToken,
  attachRefreshCookie
};
