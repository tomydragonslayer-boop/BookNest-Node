const Book = require('../models/book.model');
const Comment = require('../models/comment.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, getPaginationMetadata } = require('../utils/pagination');
const { sendPaginatedSuccess, sendSuccess } = require('../utils/responseFormatter');

const publicUserSelect = 'firstName lastName profileImage';
const commentSelect = 'text user book parentComment isDeleted createdAt updatedAt';

const ensureBookExists = async (bookId) => {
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

const maskDeletedComment = (comment) => {
  if (!comment.isDeleted) {
    return comment;
  }

  return {
    ...comment,
    text: 'This comment has been deleted'
  };
};

const maskDeletedComments = (comments) => {
  return comments.map((comment) => maskDeletedComment(comment));
};

const getCommentById = async (commentId) => {
  const comment = await Comment.findById(commentId)
    .select(commentSelect)
    .populate({
      path: 'user',
      select: publicUserSelect
    });

  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  return comment;
};

const getCommentResponse = async (commentId) => {
  const comment = await Comment.findById(commentId)
    .select(commentSelect)
    .populate({
      path: 'user',
      select: publicUserSelect
    })
    .lean();

  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  return maskDeletedComment(comment);
};

const getTopLevelCommentsForBook = asyncHandler(async (req, res) => {
  await ensureBookExists(req.params.bookId);

  const { skip, limit, page } = getPagination(req.query);
  const filter = {
    book: req.params.bookId,
    parentComment: null
  };

  const comments = await Comment.find(filter)
    .select(commentSelect)
    .populate({
      path: 'user',
      select: publicUserSelect
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalItems = await Comment.countDocuments(filter);
  const pagination = getPaginationMetadata(totalItems, page, limit);

  return sendPaginatedSuccess(
    res,
    200,
    'Comments retrieved successfully',
    maskDeletedComments(comments),
    pagination
  );
});

const createComment = asyncHandler(async (req, res) => {
  await ensureBookExists(req.params.bookId);

  const comment = await Comment.create({
    text: req.body.text,
    user: req.user._id,
    book: req.params.bookId,
    parentComment: null
  });

  const commentResponse = await getCommentResponse(comment._id);

  return sendSuccess(res, 201, 'Comment created successfully', commentResponse);
});

const getRepliesForComment = asyncHandler(async (req, res) => {
  const parentComment = await getCommentById(req.params.id);
  const { skip, limit, page } = getPagination(req.query);
  const filter = {
    parentComment: parentComment._id
  };

  const replies = await Comment.find(filter)
    .select(commentSelect)
    .populate({
      path: 'user',
      select: publicUserSelect
    })
    .sort({ createdAt: 1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalItems = await Comment.countDocuments(filter);
  const pagination = getPaginationMetadata(totalItems, page, limit);

  return sendPaginatedSuccess(
    res,
    200,
    'Replies retrieved successfully',
    maskDeletedComments(replies),
    pagination
  );
});

const replyToComment = asyncHandler(async (req, res) => {
  const parentComment = await getCommentById(req.params.id);

  const reply = await Comment.create({
    text: req.body.text,
    user: req.user._id,
    book: parentComment.book,
    parentComment: parentComment._id
  });

  const replyResponse = await getCommentResponse(reply._id);

  return sendSuccess(res, 201, 'Reply created successfully', replyResponse);
});

const updateComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);

  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  if (comment.isDeleted) {
    throw new AppError('Deleted comments cannot be updated', 400);
  }

  if (comment.user.toString() !== req.user._id.toString()) {
    throw new AppError('You can only update your own comment', 403);
  }

  comment.text = req.body.text;
  await comment.save();

  const commentResponse = await getCommentResponse(comment._id);

  return sendSuccess(res, 200, 'Comment updated successfully', commentResponse);
});

const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);

  if (!comment) {
    throw new AppError('Comment not found', 404);
  }

  const isOwner = comment.user.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  if (!isOwner && !isAdmin) {
    throw new AppError('You do not have permission to delete this comment', 403);
  }

  comment.isDeleted = true;
  await comment.save();

  return sendSuccess(res, 200, 'Comment deleted successfully');
});

module.exports = {
  getTopLevelCommentsForBook,
  createComment,
  getRepliesForComment,
  replyToComment,
  updateComment,
  deleteComment
};
