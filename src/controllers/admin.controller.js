const Book = require('../models/book.model');
const Comment = require('../models/comment.model');
const User = require('../models/user.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, getPaginationMetadata } = require('../utils/pagination');
const { sendPaginatedSuccess, sendSuccess } = require('../utils/responseFormatter');

const userSelect = 'firstName lastName email role profileImage isActive createdAt updatedAt';
const bookSelect = 'title author description genres tags coverImage fileUrl fileType uploadedBy averageRating reviewCount source externalId isPublished createdAt updatedAt';
const commentSelect = 'text user book isDeleted createdAt updatedAt';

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
  if (req.params.id === req.user._id.toString() && req.body.isActive === false) {
    throw new AppError('Admins cannot deactivate their own account', 400);
  }

  const user = await User.findByIdAndUpdate(
    req.params.id,
    {
      isActive: req.body.isActive
    },
    {
      new: true,
      runValidators: true
    }
  )
    .select(userSelect)
    .lean();

  if (!user) {
    throw new AppError('User not found', 404);
  }

  return sendSuccess(res, 200, 'User status updated successfully', user);
});

const deleteUser = asyncHandler(async (req, res) => {
  if (req.params.id === req.user._id.toString()) {
    throw new AppError('Admins cannot delete their own account', 400);
  }

  const user = await User.findById(req.params.id);

  if (!user) {
    throw new AppError('User not found', 404);
  }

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

  return sendSuccess(res, 200, 'Book status updated successfully', book);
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

  const recentComments = await Comment.find({})
    .select(commentSelect)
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

  const [totalUsers, activeUsers, totalBooks, pendingUploads, totalComments] = await Promise.all([
    User.countDocuments({}),
    User.countDocuments({ isActive: true }),
    Book.countDocuments({}),
    Book.countDocuments({ isPublished: false }),
    Comment.countDocuments({})
  ]);

  return sendSuccess(res, 200, 'Admin activity retrieved successfully', {
    stats: {
      totalUsers,
      activeUsers,
      totalBooks,
      pendingUploads,
      totalComments
    },
    recentUploads,
    recentComments
  });
});

module.exports = {
  listUsers,
  updateUserStatus,
  deleteUser,
  listBooks,
  updateBookStatus,
  getActivity
};
