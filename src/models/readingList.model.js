const mongoose = require('mongoose');

const readingListSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Reading list name is required'],
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Reading list owner is required']
    },
    books: {
      type: [
        {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'Book'
        }
      ],
      default: []
    },
    isPublic: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

// User index accelerates fetching all reading lists owned by the current user.
readingListSchema.index({ user: 1 });

const ReadingList = mongoose.model('ReadingList', readingListSchema);

module.exports = ReadingList;
