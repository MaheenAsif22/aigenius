const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const {
  getUserByEmail,
  getUserById,
  refreshTokenStore
} = require('../config/database');
const {
  createAccessToken,
  createRefreshToken,
  attachRefreshCookie
} = require('../utils/tokenUtils');

/**
 * Controller 1: Login user
 */
async function loginUser(req, res, next) {
  try {
    // Step 1: Extract email and password from req.body
    const { email, password } = req.body;
    
    // If either is missing or empty string
    if (!email || !password || email.trim() === '' || password.trim() === '') {
      return res.status(400).json({
        status: "fail",
        message: "Email and password are required fields."
      });
    }

    // Step 2: Find user with getUserByEmail(email)
    const user = getUserByEmail(email);
    if (!user) {
      return res.status(401).json({
        status: "fail",
        message: "These credentials do not match our records."
      });
    }

    // Step 3: Compare passwords
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        status: "fail",
        message: "These credentials do not match our records."
      });
    }

    // Step 4: Build the safe payload
    const payload = {
      id: user.id,
      email: user.email,
      role: user.role
    };

    // Step 5: Generate tokens
    const accessToken = createAccessToken(payload);
    const refreshToken = createRefreshToken(payload);

    // Step 6: Attach refresh token to httpOnly cookie
    attachRefreshCookie(res, refreshToken);

    // Step 7: Return 200 response
    return res.status(200).json({
      status: "success",
      message: "Welcome back! You have logged in successfully.",
      accessToken: accessToken,
      expiresIn: "15 minutes",
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Controller 2: Refresh access token
 */
function refreshAccessToken(req, res, next) {
  try {
    // Step 1: Read cookie
    const token = req.cookies['nv_refresh_token'];
    if (!token) {
      return res.status(401).json({
        status: "fail",
        message: "No refresh token present. Please log in again."
      });
    }

    // Step 2: Check whitelist
    if (!refreshTokenStore.has(token)) {
      return res.status(401).json({
        status: "fail",
        message: "Refresh token has been revoked or is unrecognized."
      });
    }

    // Step 3: Verify with jwt.verify
    try {
      const decoded = jwt.verify(token, process.env.REFRESH_TOKEN_SECRET);
      
      // Step 4: Build payload from decoded
      const payload = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role
      };

      // Step 5: Issue new access token
      const newAccessToken = createAccessToken(payload);

      // Step 6: Return 200
      return res.status(200).json({
        status: "success",
        message: "Access token renewed successfully.",
        accessToken: newAccessToken,
        expiresIn: "15 minutes"
      });
    } catch (error) {
      if (error.name === 'TokenExpiredError') {
        return res.status(401).json({
          status: "fail",
          message: "Refresh token expired. Your session has ended. Please log in."
        });
      }
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          status: "fail",
          message: "Refresh token is invalid."
        });
      }
      throw error; // Let outer block catch unexpected errors
    }
  } catch (error) {
    next(error);
  }
}

/**
 * Controller 3: Logout user
 */
function logoutUser(req, res, next) {
  try {
    // Step 1: Read cookie
    const token = req.cookies['nv_refresh_token'];

    // Step 2: If token exists → delete from whitelist
    if (token) {
      refreshTokenStore.delete(token);
    }

    // Step 3: Clear the cookie
    res.clearCookie('nv_refresh_token', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict'
    });

    // Step 4: Return 200
    return res.status(200).json({
      status: "success",
      message: "You have been securely logged out."
    });
  } catch (error) {
    next(error);
  }
}

/**
 * Controller 4: Get my profile
 */
function getMyProfile(req, res, next) {
  try {
    // Step 1: Read req.currentUser (set by verifyAccessToken middleware)
    if (!req.currentUser || !req.currentUser.id) {
      return res.status(401).json({
        status: "fail",
        message: "Access denied. Authentication details missing."
      });
    }

    // Step 2: Look up full user record
    const user = getUserById(req.currentUser.id);
    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "User record not found."
      });
    }

    // Step 3: Return the user WITHOUT the password field
    return res.status(200).json({
      status: "success",
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  loginUser,
  refreshAccessToken,
  logoutUser,
  getMyProfile
};
