const jwt = require('jsonwebtoken');
const Admin = require('../models/Admin');
const { logAudit } = require('../utils/helpers');

const signToken = (id, role) => {
  return jwt.sign({ id, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const admin = await Admin.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!admin || !(await admin.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!admin.isActive) {
      return res.status(403).json({ success: false, message: 'Account is deactivated' });
    }

    admin.lastLogin = new Date();
    await admin.save({ validateBeforeSave: false });

    await logAudit(admin, 'LOGIN', 'Admin', admin._id, 'Admin logged in', req.ip);

    const token = signToken(admin._id, admin.role);
    res.json({
      success: true,
      token,
      admin: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getMe = async (req, res) => {
  res.json({
    success: true,
    admin: {
      id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
    },
  });
};

exports.createStaff = async (req, res, next) => {
  try {
    const { name, email, password, role } = req.body;
    const admin = await Admin.create({
      name,
      email,
      password,
      role: role === 'super_admin' ? 'super_admin' : 'staff',
    });

    await logAudit(req.admin, 'CREATE_ADMIN', 'Admin', admin._id, `Created ${admin.role}: ${admin.email}`, req.ip);

    res.status(201).json({
      success: true,
      data: {
        id: admin._id,
        name: admin.name,
        email: admin.email,
        role: admin.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.listAdmins = async (req, res, next) => {
  try {
    const admins = await Admin.find().select('-password').sort({ createdAt: -1 });
    res.json({ success: true, data: admins });
  } catch (error) {
    next(error);
  }
};
