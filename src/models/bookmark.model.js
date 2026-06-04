const mongoose = require('mongoose');

const bookmarkSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Bookmark user is required']
  },
  book: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    required: [true, 'Bookmark book is required']
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Compound unique index prevents duplicate bookmarks for the same user/book pair.
bookmarkSchema.index({ user: 1, book: 1 }, { unique: true });

const Bookmark = mongoose.model('Bookmark', bookmarkSchema);

module.exports = Bookmark;
