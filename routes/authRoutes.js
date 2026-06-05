const express = require('express');
const router = express.Router();

const {
  loginUser,
  refreshAccessToken,
  logoutUser,
  getMyProfile
} = require('../controllers/authController');

const { verifyAccessToken } = require('../middleware/authMiddleware');

// Public authentication routes
router.post('/login', loginUser);
router.post('/refresh', refreshAccessToken);

// Protected authentication routes
router.post('/logout', verifyAccessToken, logoutUser);
router.get('/me', verifyAccessToken, getMyProfile);

module.exports = router;
