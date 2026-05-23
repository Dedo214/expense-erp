const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { authenticate, requireRole } = require('../middleware/auth');
const { loginValidation } = require('../middleware/validation');
const { authLimiter } = require('../middleware/rateLimit');

router.post('/login', authLimiter, loginValidation, authController.login);
router.post('/refresh', authController.refresh);
router.post('/logout', authenticate, authController.logout);
router.get('/profile', authenticate, authController.getProfile);
router.put('/change-password', authenticate, authController.changePassword);
router.post('/register', authenticate, requireRole('super_admin', 'admin'), authController.register);
router.post('/forgot-password', authController.forgotPassword);
router.post('/reset-password', authController.resetPasswordWithToken);
router.put('/profile', authenticate, authController.updateProfile);
router.get('/check-session', authenticate, authController.checkSession);

module.exports = router;
