// routes/profile.js
const express = require('express');
const router = express.Router();
const authenticateToken = require('../middleware/authMiddleware');
const { getUserProfile, getUserActivity } = require('../controllers/userController');

// Secure these routes with JWT middleware
router.get('/me', authenticateToken, getUserProfile);
router.get('/user-activity', authenticateToken, getUserActivity);

module.exports = router;
