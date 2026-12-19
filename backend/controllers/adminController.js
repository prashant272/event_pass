const QRCode = require('qrcode');
const PDFDocument = require('pdfkit');
const Guest = require('../models/Guest');
const Table = require('../models/Table');
const Event = require('../models/Event');
const CommonQR = require('../models/CommonQR');
const ScanLog = require('../models/ScanLog');
const AuditLog = require('../models/AuditLog');
const Setting = require('../models/Setting');
const PhotoSubmission = require('../models/PhotoSubmission');
const { logAudit } = require('../utils/helpers');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalGuests,
      assignedGuests,
      checkedInGuests,
      totalTables,
      totalEvents,
      commonQR,
      recentGuests,
    ] = await Promise.all([
      Guest.countDocuments(),
      Guest.countDocuments({ tableId: { $ne: null } }),
      Guest.countDocuments({ status: 'checked_in' }),
      Table.countDocuments({ isActive: true }),
      Event.countDocuments(),
      CommonQR.findOne().sort({ createdAt: -1 }),
      Guest.find().populate('tableId', 'tableNumber blockOrHall').populate('eventId', 'name').sort({ createdAt: -1 }).limit(8),
    ]);

    const unassignedGuests = totalGuests - assignedGuests;
    const totalScans = commonQR ? commonQR.scanCount : 0;

    // Last 7 days registration trend
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
    sevenDaysAgo.setHours(0, 0, 0, 0);

    const dailyAgg = await Guest.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    res.json({
      success: true,
      stats: {
        totalGuests,
        assignedGuests,
        unassignedGuests,
        checkedInGuests,
        totalTables,
        totalEvents,
        totalScans,
      },
      dailyRegistrations: dailyAgg.map((d) => ({ date: d._id, count: d.count })),
      recentGuests,
    });
  } catch (error) {
    next(error);
  }
};

exports.getCommonQR = async (req, res, next) => {
  try {
    let event = await Event.findOne({ isDefault: true }) || (await Event.findOne().sort({ createdAt: -1 }));
    let qr = await CommonQR.findOne().populate('eventId', 'name date venue');

    const defaultTargetUrl = `${process.env.FRONTEND_URL || 'http://localhost:5173'}/register`;

    if (!qr && event) {
      qr = await CommonQR.create({
        title: `${event.name} - Official Registration QR`,
        targetUrl: defaultTargetUrl,
        eventId: event._id,
      });
      qr = await CommonQR.findById(qr._id).populate('eventId', 'name date venue');
    }

    if (!qr) {
      return res.json({ success: true, qr: null, qrDataUrl: null });
    }

    const qrDataUrl = await QRCode.toDataURL(qr.targetUrl, {
      width: 500,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    });

    res.json({ success: true, qr, qrDataUrl });
  } catch (error) {
    next(error);
  }
};

exports.updateCommonQR = async (req, res, next) => {
  try {
    const { title, targetUrl, eventId, isActive } = req.body;
    let qr = await CommonQR.findOne();
    if (!qr) {
      qr = await CommonQR.create({
        title: title || 'Official Event Pass Registration QR',
        targetUrl: targetUrl || `${process.env.FRONTEND_URL || 'http://localhost:5173'}/register`,
        eventId,
        isActive: isActive !== undefined ? isActive : true,
      });
    } else {
      if (title !== undefined) qr.title = title;
      if (targetUrl !== undefined) qr.targetUrl = targetUrl;
      if (eventId !== undefined) qr.eventId = eventId;
      if (isActive !== undefined) qr.isActive = isActive;
      qr.lastGeneratedAt = new Date();
      await qr.save();
    }

    await logAudit(req.admin, 'UPDATE_COMMON_QR', 'CommonQR', qr._id, `Updated Common QR URL to ${qr.targetUrl}`, req.ip);

    const populated = await CommonQR.findById(qr._id).populate('eventId', 'name date venue');
    const qrDataUrl = await QRCode.toDataURL(populated.targetUrl, { width: 500, margin: 2 });

    res.json({ success: true, qr: populated, qrDataUrl });
  } catch (error) {
    next(error);
  }
};

exports.downloadCommonQRPng = async (req, res, next) => {
  try {
    const qr = await CommonQR.findOne();
    const url = qr ? qr.targetUrl : `${process.env.FRONTEND_URL || 'http://localhost:5173'}/register`;

    const buffer = await QRCode.toBuffer(url, {
      width: 1000,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    });

    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Content-Disposition', 'attachment; filename="event-common-qr.png"');
    res.send(buffer);
  } catch (error) {
    next(error);
  }
};

exports.downloadCommonQRPdf = async (req, res, next) => {
  try {
    const qr = await CommonQR.findOne().populate('eventId', 'name date venue');
    const url = qr ? qr.targetUrl : `${process.env.FRONTEND_URL || 'http://localhost:5173'}/register`;
    const eventName = qr?.eventId?.name || 'Event Pass Registration';
    const eventVenue = qr?.eventId?.venue || '';

    const qrBuffer = await QRCode.toBuffer(url, {
      width: 600,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    });

    const doc = new PDFDocument({ size: 'A4', margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename="event-qr-sticker.pdf"');
    doc.pipe(res);

    doc.fontSize(22).fillColor('#1e3a8a').text(eventName, { align: 'center' });
    if (eventVenue) {
      doc.moveDown(0.3).fontSize(12).fillColor('#475569').text(eventVenue, { align: 'center' });
    }
    doc.moveDown(1.5);

    const qrSize = 280;
    const xPos = (doc.page.width - qrSize) / 2;
    doc.image(qrBuffer, xPos, doc.y, { width: qrSize, height: qrSize });

    doc.moveDown(18);
    doc.fontSize(14).fillColor('#0f172a').text('Scan to Register & View Your Digital Pass', { align: 'center' });
    doc.moveDown(0.5);
    doc.fontSize(10).fillColor('#64748b').text(url, { align: 'center' });

    doc.end();
  } catch (error) {
    next(error);
  }
};

exports.getScanLogs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(100, parseInt(req.query.limit, 10) || 25);
    const skip = (page - 1) * limit;

    const [logs, total] = await Promise.all([
      ScanLog.find().populate('eventId', 'name').sort({ createdAt: -1 }).skip(skip).limit(limit),
      ScanLog.countDocuments(),
    ]);

    res.json({
      success: true,
      data: logs,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (error) {
    next(error);
  }
};

exports.getAuditLogs = async (req, res, next) => {
  try {
    const logs = await AuditLog.find().sort({ createdAt: -1 }).limit(100);
    res.json({ success: true, data: logs });
  } catch (error) {
    next(error);
  }
};

exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Setting.findOne({ key: 'global' });
    if (!settings) {
      settings = await Setting.create({ key: 'global' });
    }
    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

exports.getPhotoSubmissions = async (req, res, next) => {
  try {
    const photos = await PhotoSubmission.find().sort({ createdAt: -1 });
    res.json({ success: true, data: photos });
  } catch (error) {
    next(error);
  }
};

exports.deletePhotoSubmission = async (req, res, next) => {
  try {
    const photo = await PhotoSubmission.findByIdAndDelete(req.params.id);
    if (!photo) {
      return res.status(404).json({ success: false, message: 'Photo not found' });
    }
    res.json({ success: true, message: 'Photo record deleted' });
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const { requireOtpForReturning, allowDuplicateMobile, customFields } = req.body;
    let settings = await Setting.findOne({ key: 'global' });
    if (!settings) {
      settings = new Setting({ key: 'global' });
    }

    if (requireOtpForReturning !== undefined) settings.requireOtpForReturning = requireOtpForReturning;
    if (allowDuplicateMobile !== undefined) settings.allowDuplicateMobile = allowDuplicateMobile;
    if (Array.isArray(customFields)) settings.customFields = customFields;

    await settings.save();
    await logAudit(req.admin, 'UPDATE_SETTINGS', 'Setting', settings._id, 'Updated system & custom fields settings', req.ip);

    res.json({ success: true, data: settings });
  } catch (error) {
    next(error);
  }
};

exports.getPhotoSubmissions = async (req, res, next) => {
  try {
    const photos = await PhotoSubmission.find().sort({ createdAt: -1 });
    res.json({ success: true, data: photos });
  } catch (error) {
    next(error);
  }
};

exports.deletePhotoSubmission = async (req, res, next) => {
  try {
    const photo = await PhotoSubmission.findByIdAndDelete(req.params.id);
    if (!photo) {
      return res.status(404).json({ success: false, message: 'Photo not found' });
    }
    res.json({ success: true, message: 'Photo record deleted' });
  } catch (error) {
    next(error);
  }
};
