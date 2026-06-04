const mongoose = require('mongoose');

const readingProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reader is required']
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: [true, 'Book is required']
    },
    progressPercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    currentPage: {
      type: Number,
      min: 1,
      default: 1
    },
    location: {
      type: String,
      trim: true,
      default: ''
    },
    lastReadAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    timestamps: true
  }
);

readingProgressSchema.index({ user: 1, book: 1 }, { unique: true });
readingProgressSchema.index({ user: 1, lastReadAt: -1 });

const ReadingProgress = mongoose.model('ReadingProgress', readingProgressSchema);

module.exports = ReadingProgress;
