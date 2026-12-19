const express = require('express');
const multer = require('multer');
const router = express.Router();
const { protectAdmin, requireRole } = require('../middleware/auth');
const adminController = require('../controllers/adminController');
const eventController = require('../controllers/eventController');
const tableController = require('../controllers/tableController');
const guestController = require('../controllers/guestController');

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

router.use(protectAdmin);

// Dashboard
router.get('/dashboard', adminController.getDashboardStats);

// Common QR Code Management
router.get('/common-qr', adminController.getCommonQR);
router.put('/common-qr', adminController.updateCommonQR);
router.get('/common-qr/download/png', adminController.downloadCommonQRPng);
router.get('/common-qr/download/pdf', adminController.downloadCommonQRPdf);

// Events
router.get('/events', eventController.getEvents);
router.post('/events', eventController.createEvent);
router.put('/events/:id', eventController.updateEvent);
router.delete('/events/:id', requireRole('super_admin'), eventController.deleteEvent);

// Tables
router.get('/tables', tableController.getTables);
router.post('/tables', tableController.createTable);
router.put('/tables/:id', tableController.updateTable);
router.delete('/tables/:id', tableController.deleteTable);
router.get('/tables/:id/guests', tableController.getTableGuests);
router.post('/tables/assign', tableController.assignGuestToTable);

// Guests
router.get('/guests', guestController.getGuests);
router.post('/guests', guestController.createGuest);
router.put('/guests/:id', guestController.updateGuest);
router.delete('/guests/:id', guestController.deleteGuest);
router.post('/guests/import-preview', upload.single('file'), guestController.previewImport);
router.post('/guests/import', upload.single('file'), guestController.importGuests);
router.get('/guests/export', guestController.exportGuests);

// Logs & Settings
router.get('/scan-logs', adminController.getScanLogs);
router.get('/audit-logs', requireRole('super_admin'), adminController.getAuditLogs);
router.get('/settings', adminController.getSettings);
router.put('/settings', requireRole('super_admin'), adminController.updateSettings);

// Photo Submissions
router.get('/photos', adminController.getPhotoSubmissions);
router.delete('/photos/:id', adminController.deletePhotoSubmission);

module.exports = router;
