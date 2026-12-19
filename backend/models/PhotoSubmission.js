const mongoose = require('mongoose');

const photoSubmissionSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    mobile: {
      type: String,
      trim: true,
      default: '',
    },
    photoUrl: {
      type: String,
      required: true,
    },
    r2Key: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PhotoSubmission', photoSubmissionSchema);
