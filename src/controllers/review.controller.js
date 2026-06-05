const Book = require('../models/book.model');
const Review = require('../models/review.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const notificationService = require('../services/notification.service');
const { getPagination, getPaginationMetadata } = require('../utils/pagination');
const { sendPaginatedSuccess, sendSuccess } = require('../utils/responseFormatter');

const publicUserSelect = 'firstName lastName profileImage';
const reviewSelect = 'rating text user book createdAt updatedAt';

const ensureBookExists = async (bookId) => {
  const book = await Book.findOne({
    _id: bookId,
    isPublished: true
  })
    .select('_id title uploadedBy')
    .lean();

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  return book;
};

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

  const averageRating = ratingSummary
    ? Number(ratingSummary.averageRating.toFixed(1))
    : 0;
  const reviewCount = ratingSummary ? ratingSummary.reviewCount : 0;

  await Book.findByIdAndUpdate(bookId, {
    averageRating,
    reviewCount
  });
};

const getReviewResponse = async (reviewId) => {
  const review = await Review.findById(reviewId)
    .select(reviewSelect)
    .populate({
      path: 'user',
      select: publicUserSelect
    })
    .lean();

  if (!review) {
    throw new AppError('Review not found', 404);
  }

  return review;
};

const getUserDisplayName = (user) => [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || 'A reader';

const getReviewsForBook = asyncHandler(async (req, res) => {
  await ensureBookExists(req.params.bookId);

  const { skip, limit, page } = getPagination(req.query);
  const filter = {
    book: req.params.bookId
  };

  const reviews = await Review.find(filter)
    .select(reviewSelect)
    .populate({
      path: 'user',
      select: publicUserSelect
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalItems = await Review.countDocuments(filter);
  const pagination = getPaginationMetadata(totalItems, page, limit);

  return sendPaginatedSuccess(res, 200, 'Reviews retrieved successfully', reviews, pagination);
});

const createReview = asyncHandler(async (req, res) => {
  const book = await ensureBookExists(req.params.bookId);

  const existingReview = await Review.findOne({
    user: req.user._id,
    book: req.params.bookId
  })
    .select('_id')
    .lean();

  if (existingReview) {
    throw new AppError('You have already reviewed this book', 409);
  }

  const review = await Review.create({
    rating: req.body.rating,
    text: req.body.text,
    user: req.user._id,
    book: req.params.bookId
  });

  await recalculateBookRating(review.book);

  const reviewResponse = await getReviewResponse(review._id);

  if (book.uploadedBy && book.uploadedBy.toString() !== req.user._id.toString()) {
    const reviewerName = getUserDisplayName(reviewResponse.user);

    await notificationService.createNotification({
      recipient: book.uploadedBy,
      type: 'new_review',
      message: `${reviewerName} reviewed your book "${book.title}".`,
      relatedBook: book._id,
      relatedUser: req.user._id,
      actionPath: `/books/${book._id}`
    });
  }

  return sendSuccess(res, 201, 'Review created successfully', reviewResponse);
});

const updateReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) {
    throw new AppError('Review not found', 404);
  }

  if (review.user.toString() !== req.user._id.toString()) {
    throw new AppError('You can only update your own review', 403);
  }

  if (Object.prototype.hasOwnProperty.call(req.body, 'rating')) {
    review.rating = req.body.rating;
  }

  if (Object.prototype.hasOwnProperty.call(req.body, 'text')) {
    review.text = req.body.text;
  }

  await review.save();
  await recalculateBookRating(review.book);

  const reviewResponse = await getReviewResponse(review._id);

  return sendSuccess(res, 200, 'Review updated successfully', reviewResponse);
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

  const isOwner = review.user.toString() === req.user._id.toString();
  const isAdmin = ['admin', 'superadmin'].includes(req.user.role);

  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to delete this review', 403);
  }

  const bookId = review.book?._id || review.book;
  const bookTitle = review.book?.title || 'a book';
  const reviewOwner = review.user;

  await review.deleteOne();
  await recalculateBookRating(bookId);

  if (!isOwner && reviewOwner) {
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

module.exports = {
  getReviewsForBook,
  createReview,
  updateReview,
  deleteReview
};
