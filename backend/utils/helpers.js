const crypto = require('crypto');
const AuditLog = require('../models/AuditLog');

const generateGuestId = () => {
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  return `GST-${timePart}${randomPart}`;
};

const generateOTP = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

const maskMobile = (mobile) => {
  if (!mobile || mobile.length < 4) return '****';
  return `${mobile.slice(0, 2)}${'*'.repeat(Math.max(mobile.length - 4, 2))}${mobile.slice(-2)}`;
};

const normalizeMobile = (mobile) => {
  return String(mobile || '').replace(/\D/g, '').slice(-10);
};

const logAudit = async (admin, action, entityType, entityId = '', details = '', ipAddress = '') => {
  try {
    if (!admin) return;
    await AuditLog.create({
      adminId: admin._id,
      adminEmail: admin.email,
      action,
      entityType,
      entityId: String(entityId || ''),
      details,
      ipAddress,
    });
  } catch (err) {
    console.error('Audit log error:', err.message);
  }
};

module.exports = {
  generateGuestId,
  generateOTP,
  maskMobile,
  normalizeMobile,
  logAudit,
};
