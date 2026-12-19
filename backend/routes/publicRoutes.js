const express = require('express');
const multer = require('multer');
const router = express.Router();
const publicController = require('../controllers/publicController');

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

router.get('/config', publicController.getRegistrationConfig);
router.post('/register', publicController.registerOrLookupGuest);
router.post('/verify-otp', publicController.verifyGuestOtp);
router.get('/pass', publicController.getGuestPass);
router.post('/upload-photo', upload.single('photo'), publicController.uploadGuestPhoto);

module.exports = router;
