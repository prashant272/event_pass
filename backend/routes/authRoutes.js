const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { protectAdmin, requireRole } = require('../middleware/auth');

router.post('/login', authController.login);
router.get('/me', protectAdmin, authController.getMe);
router.post('/staff', protectAdmin, requireRole('super_admin'), authController.createStaff);
router.get('/staff', protectAdmin, requireRole('super_admin'), authController.listAdmins);

module.exports = router;
