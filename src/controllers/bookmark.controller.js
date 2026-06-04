const Book = require('../models/book.model');
const Bookmark = require('../models/bookmark.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, getPaginationMetadata } = require('../utils/pagination');
const { sendPaginatedSuccess, sendSuccess } = require('../utils/responseFormatter');

const bookmarkedBookSelect = 'title author description genres tags coverImage averageRating reviewCount source isPublished createdAt updatedAt';

const ensurePublishedBookExists = async (bookId) => {
  const book = await Book.findOne({
    _id: bookId,
    isPublished: true
  })
    .select('_id')
    .lean();

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  return book;
};

const getCurrentUserBookmarks = asyncHandler(async (req, res) => {
  const { skip, limit, page } = getPagination(req.query);
  const filter = {
    user: req.user._id
  };

  const bookmarks = await Bookmark.find(filter)
    .select('book createdAt')
    .populate({
      path: 'book',
      match: { isPublished: true },
      select: bookmarkedBookSelect
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const visibleBookmarks = bookmarks.filter((bookmark) => bookmark.book);
  const totalItems = await Bookmark.countDocuments(filter);
  const pagination = getPaginationMetadata(totalItems, page, limit);

  return sendPaginatedSuccess(
    res,
    200,
    'Bookmarks retrieved successfully',
    visibleBookmarks,
    pagination
  );
});

const addBookmark = asyncHandler(async (req, res) => {
  await ensurePublishedBookExists(req.body.bookId);

  const existingBookmark = await Bookmark.findOne({
    user: req.user._id,
    book: req.body.bookId
  })
    .select('_id')
    .lean();

  if (existingBookmark) {
    throw new AppError('Book is already bookmarked', 409);
  }

  const bookmark = await Bookmark.create({
    user: req.user._id,
    book: req.body.bookId
  });

  const bookmarkResponse = await Bookmark.findById(bookmark._id)
    .select('book createdAt')
    .populate({
      path: 'book',
      select: bookmarkedBookSelect
    })
    .lean();

  return sendSuccess(res, 201, 'Bookmark added successfully', bookmarkResponse);
});

const removeBookmark = asyncHandler(async (req, res) => {
  const bookmark = await Bookmark.findOne({
    user: req.user._id,
    book: req.params.bookId
  });

  if (!bookmark) {
    throw new AppError('Bookmark not found', 404);
  }

  await bookmark.deleteOne();

  return sendSuccess(res, 200, 'Bookmark removed successfully');
});

module.exports = {
  getCurrentUserBookmarks,
  addBookmark,
  removeBookmark
};
