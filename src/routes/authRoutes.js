const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { authLimiter } = require('../middleware/rateLimiter');
const {
  registerRules,
  loginRules,
  validate,
} = require('../middleware/validators');

router.post('/register', authLimiter, registerRules, validate, authController.register);

router.post('/login', authLimiter, loginRules, validate, authController.login);

router.get('/me', protect, authController.getMe);

module.exports = router;
