const mongoose = require('mongoose');

const commonQRSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      default: 'Official Event Pass Registration QR',
      trim: true,
    },
    targetUrl: {
      type: String,
      required: true,
      trim: true,
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    scanCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastGeneratedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CommonQR', commonQRSchema);
