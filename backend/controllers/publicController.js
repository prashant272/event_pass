const jwt = require('jsonwebtoken');
const Event = require('../models/Event');
const Guest = require('../models/Guest');
const CommonQR = require('../models/CommonQR');
const ScanLog = require('../models/ScanLog');
const Setting = require('../models/Setting');
const PhotoSubmission = require('../models/PhotoSubmission');
const { uploadToR2 } = require('../services/r2Service');
const { generateGuestId, generateOTP, maskMobile, normalizeMobile } = require('../utils/helpers');

const getActiveEvent = async () => {
  let event = await Event.findOne({ isDefault: true, status: { $in: ['active', 'upcoming'] } });
  if (!event) {
    event = await Event.findOne({ status: { $in: ['active', 'upcoming'] } }).sort({ createdAt: -1 });
  }
  return event;
};

exports.getRegistrationConfig = async (req, res, next) => {
  try {
    const event = await getActiveEvent();
    let settings = await Setting.findOne({ key: 'global' });
    if (!settings) {
      settings = await Setting.create({ key: 'global' });
    }

    if (event) {
      await CommonQR.findOneAndUpdate(
        { eventId: event._id },
        { $inc: { scanCount: 1 } },
        { new: true }
      );
      await ScanLog.create({
        eventId: event._id,
        scanStatus: 'opened',
        deviceInfo: req.headers['user-agent']?.slice(0, 120) || 'Unknown',
        userAgent: req.headers['user-agent'] || '',
        ipAddress: req.ip || '',
      });
    }

    res.json({
      success: true,
      event: event || null,
      customFields: (settings.customFields || []).filter((f) => f.visible),
      requireOtpForReturning: settings.requireOtpForReturning,
    });
  } catch (error) {
    next(error);
  }
};

exports.registerOrLookupGuest = async (req, res, next) => {
  try {
    const { identifier, mobile, attendeeName, attendeeMobile } = req.body;
    const rawInput = (identifier || mobile || '').trim();

    if (!rawInput) {
      return res.status(400).json({ success: false, message: 'Please enter your Pass Number or Mobile Number' });
    }
    if (!attendeeName || !attendeeName.trim()) {
      return res.status(400).json({ success: false, message: 'Please enter the attendee name' });
    }
    const cleanAttendeeMobile = normalizeMobile(attendeeMobile);
    if (!cleanAttendeeMobile || cleanAttendeeMobile.length < 10) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit attendee mobile number' });
    }

    const event = await getActiveEvent();
    if (!event) {
      return res.status(404).json({ success: false, message: 'No active event found' });
    }

    const escaped = rawInput.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const cleanMobile = normalizeMobile(rawInput);
    const query = {
      eventId: event._id,
      $or: [
        { guestId: new RegExp(`^${escaped}$`, 'i') },
        { passNumbers: new RegExp(`^${escaped}$`, 'i') },
      ],
    };

    if (cleanMobile && cleanMobile.length >= 10) {
      query.$or.push({ mobile: cleanMobile });
    }

    const guest = await Guest.findOne(query).populate('eventId').populate('tableId');

    if (!guest) {
      return res.status(404).json({
        success: false,
        message: 'No pass found for this Pass No or Mobile Number. Please contact the event registration desk.',
      });
    }

    if (guest.mobile !== cleanAttendeeMobile) {
      return res.status(403).json({
        success: false,
        message: 'Pass Number and Mobile Number do not match. Please enter the registered mobile number.',
      });
    }

    guest.attendeeName = attendeeName.trim();
    guest.attendeeMobile = cleanAttendeeMobile;
    guest.status = 'checked_in';
    await guest.save();

    await ScanLog.create({
      eventId: event._id,
      guestId: guest.guestId,
      mobileMasked: maskMobile(guest.mobile),
      scanStatus: 'verified',
      deviceInfo: req.headers['user-agent']?.slice(0, 120) || 'Unknown',
      ipAddress: req.ip || '',
    });

    const guestToken = jwt.sign(
      { guestId: guest.guestId, id: guest._id, type: 'guest' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    const allPasses = await Guest.find({ mobile: guest.mobile, eventId: event._id })
      .populate('eventId')
      .populate('tableId')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      token: guestToken,
      pass: formatGuestPass(guest),
      passes: allPasses.map(formatGuestPass),
    });
  } catch (error) {
    next(error);
  }
};

exports.verifyGuestOtp = async (req, res, next) => {
  try {
    const { identifier, mobile, otp } = req.body;
    const rawInput = (identifier || mobile || '').trim();

    if (!rawInput || !otp) {
      return res.status(400).json({ success: false, message: 'Pass/Mobile number and OTP are required' });
    }

    const event = await getActiveEvent();
    if (!event) {
      return res.status(404).json({ success: false, message: 'No active event found' });
    }

    const escaped = rawInput.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const cleanMobile = normalizeMobile(rawInput);
    const query = {
      eventId: event._id,
      $or: [
        { guestId: new RegExp(`^${escaped}$`, 'i') },
        { passNumbers: new RegExp(`^${escaped}$`, 'i') },
      ],
    };
    if (cleanMobile && cleanMobile.length >= 10) {
      query.$or.push({ mobile: cleanMobile });
    }

    const guest = await Guest.findOne(query)
      .select('+otpCode +otpExpiresAt')
      .populate('eventId')
      .populate('tableId');

    if (!guest) {
      return res.status(404).json({ success: false, message: 'Guest record not found' });
    }

    if (!guest.otpCode || guest.otpCode !== String(otp).trim()) {
      return res.status(400).json({ success: false, message: 'Invalid OTP code' });
    }

    if (guest.otpExpiresAt && guest.otpExpiresAt < new Date()) {
      return res.status(400).json({ success: false, message: 'OTP has expired. Please request a new one.' });
    }

    guest.isVerified = true;
    guest.otpCode = undefined;
    guest.otpExpiresAt = undefined;
    await guest.save();

    await ScanLog.create({
      eventId: event._id,
      guestId: guest.guestId,
      mobileMasked: maskMobile(cleanMobile),
      scanStatus: 'verified',
      deviceInfo: req.headers['user-agent']?.slice(0, 120) || 'Unknown',
      ipAddress: req.ip || '',
    });

    const guestToken = jwt.sign(
      { guestId: guest.guestId, id: guest._id, type: 'guest' },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    const allPasses = await Guest.find({ mobile: guest.mobile, eventId: event._id })
      .populate('eventId')
      .populate('tableId')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      token: guestToken,
      pass: formatGuestPass(guest),
      passes: allPasses.map(formatGuestPass),
    });
  } catch (error) {
    next(error);
  }
};

exports.getGuestPass = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Verification required to view pass' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded.type !== 'guest') {
      return res.status(401).json({ success: false, message: 'Invalid guest token' });
    }

    const guest = await Guest.findById(decoded.id).populate('eventId').populate('tableId');
    if (!guest) {
      return res.status(404).json({ success: false, message: 'Pass not found' });
    }

    const allPasses = await Guest.find({ mobile: guest.mobile, eventId: guest.eventId._id })
      .populate('eventId')
      .populate('tableId')
      .sort({ createdAt: 1 });

    res.json({
      success: true,
      pass: formatGuestPass(guest),
      passes: allPasses.map(formatGuestPass),
    });
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Session expired. Please verify OTP again.' });
    }
    next(error);
  }
};

function formatGuestPass(guest) {
  return {
    guestId: guest.guestId,
    passNumbers: guest.passNumbers?.length ? guest.passNumbers : [guest.guestId],
    numberOfPeople: guest.numberOfPeople || 1,
    fullName: guest.fullName,
    mobileMasked: maskMobile(guest.mobile),
    attendeeName: guest.attendeeName || '',
    attendeeMobile: guest.attendeeMobile || '',
    awardCategory: guest.awardCategory || '',
    paymentStatus: guest.paymentStatus || 'paid',
    dueAmount: guest.dueAmount || 0,
    email: guest.email,
    company: guest.company,
    designation: guest.designation,
    status: guest.status,
    seatingInfo: guest.seatingInfo,
    customFields: guest.customFields ? Object.fromEntries(guest.customFields) : {},
    registeredAt: guest.registeredAt,
    event: guest.eventId
      ? {
          name: guest.eventId.name,
          date: guest.eventId.date,
          time: guest.eventId.time,
          venue: guest.eventId.venue,
          description: guest.eventId.description,
          additionalInstructions: guest.eventId.additionalInstructions,
        }
      : null,
    table: guest.tableId
      ? {
          tableNumber: guest.tableId.tableNumber,
          blockOrHall: guest.tableId.blockOrHall,
          capacity: guest.tableId.capacity,
          notes: guest.tableId.notes,
        }
      : null,
  };
}

exports.uploadGuestPhoto = async (req, res, next) => {
  try {
    const { name, mobile } = req.body;
    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'Name is required' });
    }
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please select a photo to upload' });
    }

    const { key, url } = await uploadToR2(req.file.buffer, req.file.originalname, req.file.mimetype);

    const submission = await PhotoSubmission.create({
      name: name.trim(),
      mobile: mobile ? mobile.trim() : '',
      photoUrl: url,
      r2Key: key,
    });

    res.status(201).json({
      success: true,
      message: 'Photo uploaded successfully!',
      data: submission,
    });
  } catch (error) {
    next(error);
  }
};
