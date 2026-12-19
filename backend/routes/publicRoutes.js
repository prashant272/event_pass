const express = require('express');
const router = express.Router();
const publicController = require('../controllers/publicController');

router.get('/config', publicController.getRegistrationConfig);
router.post('/register', publicController.registerOrLookupGuest);
router.post('/verify-otp', publicController.verifyGuestOtp);
router.get('/pass', publicController.getGuestPass);

module.exports = router;
