const Book = require('../models/book.model');
const ReadingList = require('../models/readingList.model');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, getPaginationMetadata } = require('../utils/pagination');
const { sendPaginatedSuccess, sendSuccess } = require('../utils/responseFormatter');

const bookSelect = 'title author description genres tags coverImage averageRating reviewCount source isPublished createdAt updatedAt';
const ownerSelect = 'firstName lastName profileImage';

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

const isOwner = (readingList, user) => {
  if (!readingList || !user) {
    return false;
  }

  return readingList.user.toString() === user._id.toString();
};

const ensureOwner = (readingList, user) => {
  if (!isOwner(readingList, user)) {
    throw new AppError('You do not have permission to modify this reading list', 403);
  }
};

const getReadingListResponse = async (readingListId) => {
  const readingList = await ReadingList.findById(readingListId)
    .select('name description user books isPublic createdAt updatedAt')
    .populate({
      path: 'user',
      select: ownerSelect
    })
    .populate({
      path: 'books',
      match: { isPublished: true },
      select: bookSelect
    })
    .lean();

  if (!readingList) {
    throw new AppError('Reading list not found', 404);
  }

  return readingList;
};

const getCurrentUserReadingLists = asyncHandler(async (req, res) => {
  const { skip, limit, page } = getPagination(req.query);
  const filter = {
    user: req.user._id
  };

  const readingLists = await ReadingList.find(filter)
    .select('name description user books isPublic createdAt updatedAt')
    .populate({
      path: 'books',
      match: { isPublished: true },
      select: bookSelect
    })
    .sort({ updatedAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalItems = await ReadingList.countDocuments(filter);
  const pagination = getPaginationMetadata(totalItems, page, limit);

  return sendPaginatedSuccess(
    res,
    200,
    'Reading lists retrieved successfully',
    readingLists,
    pagination
  );
});

const createReadingList = asyncHandler(async (req, res) => {
  const readingList = await ReadingList.create({
    name: req.body.name,
    description: req.body.description || '',
    isPublic: req.body.isPublic || false,
    user: req.user._id,
    books: []
  });

  const readingListResponse = await getReadingListResponse(readingList._id);

  return sendSuccess(res, 201, 'Reading list created successfully', readingListResponse);
});

const getReadingListById = asyncHandler(async (req, res) => {
  const readingList = await ReadingList.findById(req.params.id)
    .select('name description user books isPublic createdAt updatedAt')
    .lean();

  if (!readingList) {
    throw new AppError('Reading list not found', 404);
  }

  const userCanView = readingList.isPublic || (req.user && isOwner(readingList, req.user));

  if (!userCanView) {
    throw new AppError('You do not have permission to view this reading list', 403);
  }

  const readingListResponse = await getReadingListResponse(readingList._id);

  return sendSuccess(res, 200, 'Reading list retrieved successfully', readingListResponse);
});

const updateReadingList = asyncHandler(async (req, res) => {
  const readingList = await ReadingList.findById(req.params.id);

  if (!readingList) {
    throw new AppError('Reading list not found', 404);
  }

  ensureOwner(readingList, req.user);

  const allowedFields = ['name', 'description', 'isPublic'];

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(req.body, field)) {
      readingList[field] = req.body[field];
    }
  }

  await readingList.save();

  const readingListResponse = await getReadingListResponse(readingList._id);

  return sendSuccess(res, 200, 'Reading list updated successfully', readingListResponse);
});

const deleteReadingList = asyncHandler(async (req, res) => {
  const readingList = await ReadingList.findById(req.params.id);

  if (!readingList) {
    throw new AppError('Reading list not found', 404);
  }

  ensureOwner(readingList, req.user);

  await readingList.deleteOne();

  return sendSuccess(res, 200, 'Reading list deleted successfully');
});

const addBookToReadingList = asyncHandler(async (req, res) => {
  const readingList = await ReadingList.findById(req.params.id);

  if (!readingList) {
    throw new AppError('Reading list not found', 404);
  }

  ensureOwner(readingList, req.user);
  await ensurePublishedBookExists(req.body.bookId);

  const bookAlreadyInList = readingList.books.some((bookId) => {
    return bookId.toString() === req.body.bookId.toString();
  });

  if (bookAlreadyInList) {
    throw new AppError('Book is already in this reading list', 409);
  }

  readingList.books.push(req.body.bookId);
  await readingList.save();

  const readingListResponse = await getReadingListResponse(readingList._id);

  return sendSuccess(res, 200, 'Book added to reading list successfully', readingListResponse);
});

const removeBookFromReadingList = asyncHandler(async (req, res) => {
  const readingList = await ReadingList.findById(req.params.id);

  if (!readingList) {
    throw new AppError('Reading list not found', 404);
  }

  ensureOwner(readingList, req.user);

  const originalBookCount = readingList.books.length;
  readingList.books = readingList.books.filter((bookId) => {
    return bookId.toString() !== req.params.bookId.toString();
  });

  if (readingList.books.length === originalBookCount) {
    throw new AppError('Book is not in this reading list', 404);
  }

  await readingList.save();

  const readingListResponse = await getReadingListResponse(readingList._id);

  return sendSuccess(res, 200, 'Book removed from reading list successfully', readingListResponse);
});

module.exports = {
  getCurrentUserReadingLists,
  createReadingList,
  getReadingListById,
  updateReadingList,
  deleteReadingList,
  addBookToReadingList,
  removeBookFromReadingList
};
