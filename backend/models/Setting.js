const mongoose = require('mongoose');

const customFieldSchema = new mongoose.Schema(
  {
    key: { type: String, required: true },
    label: { type: String, required: true },
    type: {
      type: String,
      enum: ['text', 'select', 'checkbox'],
      default: 'text',
    },
    visible: { type: Boolean, default: true },
    required: { type: Boolean, default: false },
    options: [{ type: String }],
  },
  { _id: false }
);

const settingSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'global',
      unique: true,
    },
    requireOtpForReturning: {
      type: Boolean,
      default: true,
    },
    allowDuplicateMobile: {
      type: Boolean,
      default: false,
    },
    customFields: {
      type: [customFieldSchema],
      default: [
        { key: 'city', label: 'City', type: 'text', visible: true, required: false, options: [] },
        { key: 'category', label: 'Category', type: 'select', visible: true, required: false, options: ['General', 'VIP', 'Speaker', 'Sponsor', 'Media'] },
        { key: 'specialInstructions', label: 'Special Instructions', type: 'text', visible: true, required: false, options: [] },
      ],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Setting', settingSchema);
