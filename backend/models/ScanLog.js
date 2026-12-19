const mongoose = require('mongoose');

const scanLogSchema = new mongoose.Schema(
  {
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
    },
    guestId: {
      type: String,
      default: null,
    },
    mobileMasked: {
      type: String,
      default: '',
    },
    scanStatus: {
      type: String,
      enum: ['opened', 'new_registration', 'returning_otp_sent', 'verified', 'error'],
      default: 'opened',
    },
    deviceInfo: {
      type: String,
      default: '',
    },
    userAgent: {
      type: String,
      default: '',
    },
    ipAddress: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ScanLog', scanLogSchema);
