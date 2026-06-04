const mongoose = require('mongoose');

const bookSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true
    },
    author: {
      type: String,
      required: [true, 'Author is required'],
      trim: true
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    genres: {
      type: [String],
      default: []
    },
    tags: {
      type: [String],
      default: []
    },
    coverImage: {
      type: String,
      default: null
    },
    fileUrl: {
      type: String,
      default: null
    },
    fileType: {
      type: String,
      enum: ['pdf', 'epub'],
      default: null
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Uploader is required']
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    reviewCount: {
      type: Number,
      default: 0,
      min: 0
    },
    source: {
      type: String,
      enum: ['user-uploaded', 'google-books', 'open-library'],
      default: 'user-uploaded'
    },
    externalId: {
      type: String,
      default: null
    },
    isPublished: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Text index powers MongoDB full-text search across primary discoverability fields.
bookSchema.index({
  title: 'text',
  author: 'text',
  description: 'text'
});

// Genre index accelerates genre filtering on discovery/list views.
bookSchema.index({ genres: 1 });

// Tag index accelerates tag filtering without scanning the full books collection.
bookSchema.index({ tags: 1 });

// Uploader index accelerates fetching all books uploaded by a specific user.
bookSchema.index({ uploadedBy: 1 });

// Published-state index supports public/admin filtering by moderation status.
bookSchema.index({ isPublished: 1 });

const Book = mongoose.model('Book', bookSchema);

module.exports = Book;
