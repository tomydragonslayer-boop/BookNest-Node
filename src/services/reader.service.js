const Book = require('../models/book.model');
const ReadingProgress = require('../models/readingProgress.model');
const AppError = require('../utils/AppError');

const readerBookSelect = 'title author description genres coverImage fileUrl fileType averageRating reviewCount source isPublished';
const progressSelect = 'book progressPercent currentPage location lastReadAt updatedAt';

const getPublishedReadableBook = async (bookId) => {
  const book = await Book.findOne({
    _id: bookId,
    isPublished: true
  })
    .select(readerBookSelect)
    .lean();

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  if (!book.fileUrl) {
    throw new AppError('This book does not have a readable file yet', 409);
  }

  return book;
};

const getReaderBook = async ({ bookId, userId }) => {
  const [book, progress] = await Promise.all([
    getPublishedReadableBook(bookId),
    ReadingProgress.findOne({
      user: userId,
      book: bookId
    })
      .select(progressSelect)
      .lean()
  ]);

  return {
    book,
    progress: progress || {
      book: book._id,
      progressPercent: 0,
      currentPage: 1,
      location: '',
      lastReadAt: null
    }
  };
};

const updateReadingProgress = async ({ bookId, userId, payload }) => {
  await getPublishedReadableBook(bookId);

  const progress = await ReadingProgress.findOneAndUpdate(
    {
      user: userId,
      book: bookId
    },
    {
      ...payload,
      lastReadAt: new Date()
    },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true
    }
  )
    .select(progressSelect)
    .lean();

  return progress;
};

const getReaderFile = async (bookId) => {
  const book = await getPublishedReadableBook(bookId);
  let response;

  try {
    response = await fetch(book.fileUrl);
  } catch (error) {
    throw new AppError('Readable file could not be reached', 502);
  }

  if (!response.ok) {
    throw new AppError('Readable file could not be loaded', 502);
  }

  const contentType = book.fileType === 'pdf' ? 'application/pdf' : 'application/epub+zip';
  const arrayBuffer = await response.arrayBuffer();

  return {
    buffer: Buffer.from(arrayBuffer),
    contentType,
    fileName: `${book.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'book'}.${book.fileType}`
  };
};

module.exports = {
  getReaderBook,
  updateReadingProgress,
  getReaderFile
};
