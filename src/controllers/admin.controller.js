const Book = require('../models/book.model');
const Bookmark = require('../models/bookmark.model');
const ReadingProgress = require('../models/readingProgress.model');
const Review = require('../models/review.model');
const User = require('../models/user.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const notificationService = require('../services/notification.service');
const { getPagination, getPaginationMetadata } = require('../utils/pagination');
const { sendPaginatedSuccess, sendSuccess } = require('../utils/responseFormatter');

const userSelect = 'firstName lastName email role profileImage isActive createdAt updatedAt';
const bookSelect = 'title author description genres tags coverImage fileUrl fileType uploadedBy averageRating reviewCount source externalId isPublished createdAt updatedAt';
const reviewSelect = 'rating text user book createdAt updatedAt';
const progressSelect = 'book progressPercent currentPage lastReadAt updatedAt';

const isPrivilegedRole = (role) => ['admin', 'superadmin'].includes(role);
const isSuperAdmin = (user) => user?.role === 'superadmin';

const recalculateBookRating = async (bookId) => {
  const [ratingSummary] = await Review.aggregate([
    {
      $match: {
        book: bookId
      }
    },
    {
      $group: {
        _id: '$book',
        averageRating: { $avg: '$rating' },
        reviewCount: { $sum: 1 }
      }
    }
  ]);

  await Book.findByIdAndUpdate(bookId, {
    averageRating: ratingSummary ? Number(ratingSummary.averageRating.toFixed(1)) : 0,
    reviewCount: ratingSummary ? ratingSummary.reviewCount : 0
  });
};

const ensureCanManageUser = (currentUser, targetUser, action = 'manage') => {
  if (targetUser._id.toString() === currentUser._id.toString()) {
    throw new AppError(`Admins cannot ${action} their own account`, 400);
  }

  if (targetUser.role === 'superadmin') {
    throw new AppError('The superadmin account cannot be managed from this action', 403);
  }

  if (isPrivilegedRole(targetUser.role) && !isSuperAdmin(currentUser)) {
    throw new AppError('Only the superadmin can manage admin accounts', 403);
  }
};

const listUsers = asyncHandler(async (req, res) => {
  const { skip, limit, page } = getPagination(req.query);

  const users = await User.find({})
    .select(userSelect)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalItems = await User.countDocuments({});
  const pagination = getPaginationMetadata(totalItems, page, limit);

  return sendPaginatedSuccess(res, 200, 'Users retrieved successfully', users, pagination);
});

const updateUserStatus = asyncHandler(async (req, res) => {
  const targetUser = await User.findById(req.params.id);

  if (!targetUser) {
    throw new AppError('User not found', 404);
  }

  ensureCanManageUser(req.user, targetUser, 'deactivate');

  targetUser.isActive = req.body.isActive;
  await targetUser.save();

  const user = await User.findById(targetUser._id)
    .select(userSelect)
    .lean();

  return sendSuccess(res, 200, 'User status updated successfully', user);
});

const updateUserRole = asyncHandler(async (req, res) => {
  const targetUser = await User.findById(req.params.id);

  if (!targetUser) {
    throw new AppError('User not found', 404);
  }

  ensureCanManageUser(req.user, targetUser, 'change the role of');

  targetUser.role = req.body.role;
  await targetUser.save();

  const user = await User.findById(targetUser._id)
    .select(userSelect)
    .lean();

  await notificationService.createNotification({
    recipient: targetUser._id,
    type: 'role_changed',
    message: targetUser.role === 'admin'
      ? 'Your account was promoted to admin.'
      : 'Your account was changed from admin to regular user.',
    relatedUser: req.user._id,
    actionPath: targetUser.role === 'admin' ? '/admin' : '/profile'
  });

  return sendSuccess(res, 200, 'User role updated successfully', user);
});

const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);

  if (!user) {
    throw new AppError('User not found', 404);
  }

  ensureCanManageUser(req.user, user, 'delete');

  const uploadedBooks = await Book.find({ uploadedBy: user._id })
    .select('_id')
    .lean();
  const uploadedBookIds = uploadedBooks.map((book) => book._id);
  const affectedReviewBookIds = await Review.find({
    $or: [
      { user: user._id },
      { book: { $in: uploadedBookIds } }
    ]
  }).distinct('book');

  await Promise.all([
    Review.deleteMany({
      $or: [
        { user: user._id },
        { book: { $in: uploadedBookIds } }
      ]
    }),
    Bookmark.deleteMany({
      $or: [
        { user: user._id },
        { book: { $in: uploadedBookIds } }
      ]
    }),
    ReadingProgress.deleteMany({
      $or: [
        { user: user._id },
        { book: { $in: uploadedBookIds } }
      ]
    }),
    Book.deleteMany({ uploadedBy: user._id })
  ]);

  await Promise.all(affectedReviewBookIds.map((bookId) => recalculateBookRating(bookId)));
  await user.deleteOne();

  return sendSuccess(res, 200, 'User deleted successfully');
});

const listBooks = asyncHandler(async (req, res) => {
  const { skip, limit, page } = getPagination(req.query);

  const books = await Book.find({})
    .select(bookSelect)
    .populate({
      path: 'uploadedBy',
      select: 'firstName lastName email profileImage'
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalItems = await Book.countDocuments({});
  const pagination = getPaginationMetadata(totalItems, page, limit);

  return sendPaginatedSuccess(res, 200, 'Books retrieved successfully', books, pagination);
});

const updateBookStatus = asyncHandler(async (req, res) => {
  const book = await Book.findByIdAndUpdate(
    req.params.id,
    {
      isPublished: req.body.isPublished
    },
    {
      new: true,
      runValidators: true
    }
  )
    .select(bookSelect)
    .populate({
      path: 'uploadedBy',
      select: 'firstName lastName email profileImage'
    })
    .lean();

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  if (book.uploadedBy?._id) {
    await notificationService.createNotification({
      recipient: book.uploadedBy._id,
      type: book.isPublished ? 'book_approved' : 'book_status_changed',
      message: `Your upload "${book.title}" was ${book.isPublished ? 'published' : 'unpublished'}.`,
      relatedBook: book._id,
      relatedUser: req.user._id,
      actionPath: `/books/${book._id}`
    });
  }

  return sendSuccess(res, 200, 'Book status updated successfully', book);
});

const deleteBook = asyncHandler(async (req, res) => {
  const book = await Book.findById(req.params.id);

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  const uploadedBy = book.uploadedBy;
  const title = book.title;

  await Promise.all([
    Review.deleteMany({ book: book._id }),
    Bookmark.deleteMany({ book: book._id }),
    ReadingProgress.deleteMany({ book: book._id })
  ]);
  await book.deleteOne();

  if (uploadedBy) {
    await notificationService.createNotification({
      recipient: uploadedBy,
      type: 'book_removed',
      message: `Your upload "${title}" was removed by an admin.`,
      relatedUser: req.user._id,
      actionPath: '/profile'
    });
  }

  return sendSuccess(res, 200, 'Book deleted successfully');
});

const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id)
    .populate({
      path: 'book',
      select: 'title'
    });

  if (!review) {
    throw new AppError('Review not found', 404);
  }

  const bookId = review.book?._id || review.book;
  const reviewOwner = review.user;
  const bookTitle = review.book?.title || 'a book';
  await review.deleteOne();
  await recalculateBookRating(bookId);

  if (reviewOwner) {
    await notificationService.createNotification({
      recipient: reviewOwner,
      type: 'review_removed',
      message: `Your review on "${bookTitle}" was removed by an admin.`,
      relatedBook: bookId,
      relatedUser: req.user._id,
      actionPath: `/books/${bookId}`
    });
  }

  return sendSuccess(res, 200, 'Review deleted successfully');
});

const getUserActivity = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id)
    .select(userSelect)
    .lean();

  if (!user) {
    throw new AppError('User not found', 404);
  }

  const [uploads, reviews, readingProgress, booksRead] = await Promise.all([
    Book.find({ uploadedBy: user._id })
      .select(bookSelect)
      .sort({ createdAt: -1 })
      .lean(),
    Review.find({ user: user._id })
      .select(reviewSelect)
      .populate({
        path: 'book',
        select: 'title author coverImage'
      })
      .sort({ createdAt: -1 })
      .lean(),
    ReadingProgress.find({ user: user._id })
      .select(progressSelect)
      .populate({
        path: 'book',
        select: 'title author coverImage'
      })
      .sort({ lastReadAt: -1 })
      .limit(20)
      .lean(),
    ReadingProgress.countDocuments({ user: user._id, progressPercent: 100 })
  ]);

  return sendSuccess(res, 200, 'User activity retrieved successfully', {
    user,
    stats: {
      uploads: uploads.length,
      reviews: reviews.length,
      booksRead
    },
    uploads,
    reviews,
    readingProgress
  });
});

const getActivity = asyncHandler(async (req, res) => {
  const recentUploads = await Book.find({})
    .select(bookSelect)
    .populate({
      path: 'uploadedBy',
      select: 'firstName lastName email profileImage'
    })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  const recentReviews = await Review.find({})
    .select(reviewSelect)
    .populate({
      path: 'user',
      select: 'firstName lastName email profileImage'
    })
    .populate({
      path: 'book',
      select: 'title author coverImage'
    })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  const [totalUsers, activeUsers, totalBooks, pendingUploads, totalReviews] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ isActive: true }),
    Book.countDocuments({}),
    Book.countDocuments({ isPublished: false }),
    Review.countDocuments({})
  ]);

  return sendSuccess(res, 200, 'Admin activity retrieved successfully', {
    stats: {
      totalUsers,
      activeUsers,
      totalBooks,
      pendingUploads,
      totalReviews
    },
    recentUploads,
    recentReviews
  });
});

module.exports = {
  listUsers,
  updateUserStatus,
  updateUserRole,
  deleteUser,
  getUserActivity,
  listBooks,
  updateBookStatus,
  deleteBook,
  deleteReview,
  getActivity
};
