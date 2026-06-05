const express = require('express');
const router = express.Router();

const {
  runFreeModel,
  runPremiumModel,
  clearModelCache
} = require('../controllers/modelController');

const {
  verifyAccessToken,
  authorizeRoles
} = require('../middleware/authMiddleware');

// Protected model endpoints with specific RBAC rules
router.get('/basic', verifyAccessToken, runFreeModel);

router.post(
  '/advanced',
  verifyAccessToken,
  authorizeRoles('Premium_User', 'Admin'),
  runPremiumModel
);

router.delete(
  '/cache',
  verifyAccessToken,
  authorizeRoles('Admin'),
  clearModelCache
);

module.exports = router;
