const mongoose = require('mongoose');

const guestSchema = new mongoose.Schema(
  {
    guestId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    passNumbers: {
      type: [String],
      default: [],
      index: true,
    },
    numberOfPeople: {
      type: Number,
      default: 1,
      min: 1,
    },
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    mobile: {
      type: String,
      required: [true, 'Mobile number is required'],
      trim: true,
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    company: {
      type: String,
      trim: true,
      default: '',
    },
    designation: {
      type: String,
      trim: true,
      default: '',
    },
    eventId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Event',
      required: true,
    },
    tableId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Table',
      default: null,
    },
    seatingInfo: {
      type: String,
      default: '',
    },
    attendeeName: {
      type: String,
      trim: true,
      default: '',
    },
    attendeeMobile: {
      type: String,
      trim: true,
      default: '',
    },
    awardCategory: {
      type: String,
      trim: true,
      default: '',
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'due'],
      default: 'paid',
    },
    dueAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    status: {
      type: String,
      enum: ['registered', 'checked_in', 'cancelled'],
      default: 'registered',
    },
    customFields: {
      type: Map,
      of: String,
      default: {},
    },
    otpCode: {
      type: String,
      select: false,
    },
    otpExpiresAt: {
      type: Date,
      select: false,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    registeredAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

guestSchema.index({ mobile: 1, eventId: 1 });

module.exports = mongoose.model('Guest', guestSchema);
