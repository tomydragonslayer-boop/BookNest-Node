const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  recipient: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Notification recipient is required']
  },
  type: {
    type: String,
    enum: ['new_review', 'new_comment', 'book_approved', 'review_removed', 'role_changed', 'book_removed', 'book_status_changed'],
    required: [true, 'Notification type is required']
  },
  message: {
    type: String,
    required: [true, 'Notification message is required'],
    trim: true
  },
  relatedBook: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Book',
    default: null
  },
  relatedUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  actionPath: {
    type: String,
    trim: true,
    default: null
  },
  isRead: {
    type: Boolean,
    default: false
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// Recipient/read compound index accelerates unread notification queries for a user.
notificationSchema.index({ recipient: 1, isRead: 1 });
// Created-at TTL removes notifications after the retention window while read notifications remain visible until then.
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 14 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
