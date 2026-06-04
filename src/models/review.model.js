const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: [1, 'Rating must be at least 1'],
      max: [5, 'Rating must be at most 5']
    },
    text: {
      type: String,
      required: [true, 'Review text is required'],
      trim: true
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Review user is required']
    },
    book: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Book',
      required: [true, 'Review book is required']
    }
  },
  {
    timestamps: true
  }
);

// Compound unique index prevents one user from reviewing the same book more than once.
reviewSchema.index({ user: 1, book: 1 }, { unique: true });

// Book index accelerates fetching paginated reviews for a single book.
reviewSchema.index({ book: 1 });

const Review = mongoose.model('Review', reviewSchema);

module.exports = Review;
