const Book = require('../models/book.model');
const AppError = require('../utils/AppError');
const { getPagination, getPaginationMetadata } = require('../utils/pagination');
const googleBooksService = require('./googleBooks.service');
const openLibraryService = require('./openLibrary.service');
const {
  getBookFileType,
  uploadBookFileToCloudinary,
  uploadCoverImageToCloudinary
} = require('../middlewares/upload.middleware');

const publicUploaderSelect = 'firstName lastName profileImage';
const listBookSelect = 'title author description genres tags coverImage averageRating reviewCount source isPublished uploadedBy createdAt updatedAt';
const detailBookSelect = `${listBookSelect} fileUrl fileType externalId`;
const DEFAULT_EXTERNAL_QUERY = 'popular fiction';

const getExternalUrl = (book) => {
  if (book.source === 'google-books') {
    return book.externalMetadata?.previewLink || book.externalMetadata?.infoLink || null;
  }

  if (book.source === 'open-library') {
    return book.externalId ? `${process.env.OPEN_LIBRARY_BASE_URL || 'https://openlibrary.org'}${book.externalId}` : null;
  }

  return null;
};

const normalizeExternalBook = (book) => ({
  ...book,
  _id: `${book.source}:${encodeURIComponent(book.externalId)}`,
  isExternal: true,
  externalUrl: getExternalUrl(book),
  isPublished: true
});

const normalizeStringList = (value) => {
  if (!value) {
    return [];
  }

  const rawItems = Array.isArray(value)
    ? value
    : value.split(',');

  const normalizedItems = rawItems
    .map((item) => String(item).trim())
    .filter(Boolean);

  return [...new Set(normalizedItems)];
};

const normalizeBookPayload = (payload) => {
  const normalizedPayload = { ...payload };

  if (Object.prototype.hasOwnProperty.call(payload, 'genres')) {
    normalizedPayload.genres = normalizeStringList(payload.genres);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'tags')) {
    normalizedPayload.tags = normalizeStringList(payload.tags);
  }

  return normalizedPayload;
};

const escapeRegExp = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildBookFilter = (query) => {
  const filter = {
    isPublished: true
  };

  if (query.q) {
    const searchPattern = new RegExp(escapeRegExp(query.q), 'i');

    filter.$or = [
      { title: searchPattern },
      { author: searchPattern },
      { description: searchPattern }
    ];
  }

  if (query.genre) {
    filter.genres = query.genre;
  }

  if (query.tag) {
    filter.tags = query.tag;
  }

  return filter;
};

const buildBookSort = (query) => {
  const sortBy = query.sortBy || 'createdAt';
  const sortDirection = query.sortOrder === 'asc' ? 1 : -1;

  return {
    [sortBy]: sortDirection
  };
};

const canModifyBook = (user, book) => {
  if (!user || !book) {
    return false;
  }

  if (user.role === 'admin') {
    return true;
  }

  return book.uploadedBy.toString() === user._id.toString();
};

const ensureBookCanBeModified = (user, book) => {
  if (!canModifyBook(user, book)) {
    throw new AppError('You do not have permission to modify this book', 403);
  }
};

const listBooks = async (query) => {
  const { skip, limit, page } = getPagination(query);
  const filter = buildBookFilter(query);
  const sort = buildBookSort(query);

  const [books, totalItems] = await Promise.all([
    Book.find(filter)
      .select(listBookSelect)
      .populate({
        path: 'uploadedBy',
        select: publicUploaderSelect
      })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Book.countDocuments(filter)
  ]);

  let combinedBooks = books;
  let totalItemsWithExternal = totalItems;

  if (query.includeExternal) {
    const externalResults = await searchExternalBooks({
      query,
      limit: query.externalLimit || Math.max(limit - books.length, 0)
    });

    combinedBooks = [...books, ...externalResults.books].slice(0, limit);
    totalItemsWithExternal = totalItems + externalResults.totalItems;
  }

  return {
    books: combinedBooks,
    pagination: getPaginationMetadata(totalItemsWithExternal, page, limit)
  };
};

const getExternalSearchQuery = (query) => {
  if (query.q) {
    return query.q;
  }

  if (query.genre) {
    return query.genre;
  }

  return process.env.EXTERNAL_BOOKS_DEFAULT_QUERY || DEFAULT_EXTERNAL_QUERY;
};

const searchExternalBooks = async ({ query, limit }) => {
  if (!limit || limit < 1) {
    return {
      books: [],
      totalItems: 0
    };
  }

  const searchQuery = getExternalSearchQuery(query);
  const perSourceLimit = Math.max(1, Math.ceil(limit / 2));
  const page = Number(query.page) || 1;

  const results = await Promise.allSettled([
    googleBooksService.searchBooks({
      query: searchQuery,
      startIndex: (page - 1) * perSourceLimit,
      maxResults: perSourceLimit
    }),
    openLibraryService.searchBooks({
      query: searchQuery,
      page,
      limit: perSourceLimit
    })
  ]);

  const externalBooks = results
    .flatMap((result) => (result.status === 'fulfilled' ? result.value.items : []))
    .map(normalizeExternalBook);

  const externalTotalItems = results.reduce((total, result) => {
    if (result.status !== 'fulfilled') {
      return total;
    }

    return total + (result.value.totalItems || 0);
  }, 0);

  const seen = new Set();

  const books = externalBooks
    .filter((book) => {
      const key = `${book.source}:${book.externalId}`;

      if (seen.has(key)) {
        return false;
      }

      seen.add(key);
      return true;
    })
    .slice(0, limit);

  return {
    books,
    totalItems: externalTotalItems || books.length
  };
};

const getBookById = async (bookId) => {
  const book = await Book.findOne({
    _id: bookId,
    isPublished: true
  })
    .select(detailBookSelect)
    .populate({
      path: 'uploadedBy',
      select: publicUploaderSelect
    })
    .lean();

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  return book;
};

const createBook = async ({ payload, files, user }) => {
  const bookFile = files?.bookFile?.[0];
  const coverImage = files?.coverImage?.[0];

  if (!bookFile) {
    throw new AppError('Book file is required', 400);
  }

  const fileType = getBookFileType(bookFile.mimetype);

  if (!fileType) {
    throw new AppError('Book file must be a PDF or EPUB', 400);
  }

  const normalizedPayload = normalizeBookPayload(payload);
  const uploadedBookFile = await uploadBookFileToCloudinary(bookFile);
  let uploadedCoverImage = null;

  if (coverImage) {
    uploadedCoverImage = await uploadCoverImageToCloudinary(coverImage);
  }

  const book = await Book.create({
    ...normalizedPayload,
    coverImage: uploadedCoverImage ? uploadedCoverImage.url : null,
    fileUrl: uploadedBookFile.url,
    fileType,
    uploadedBy: user._id,
    source: 'user-uploaded'
  });

  const createdBook = await Book.findById(book._id)
    .select(detailBookSelect)
    .populate({
      path: 'uploadedBy',
      select: publicUploaderSelect
    })
    .lean();

  return createdBook;
};

const updateBook = async ({ bookId, payload, user }) => {
  const book = await Book.findById(bookId);

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  ensureBookCanBeModified(user, book);

  if (Object.prototype.hasOwnProperty.call(payload, 'isPublished') && user.role !== 'admin') {
    throw new AppError('Only admins can change publication status', 403);
  }

  const normalizedPayload = normalizeBookPayload(payload);
  const allowedFields = ['title', 'author', 'description', 'genres', 'tags', 'isPublished'];

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(normalizedPayload, field)) {
      book[field] = normalizedPayload[field];
    }
  }

  await book.save();

  const updatedBook = await Book.findById(book._id)
    .select(detailBookSelect)
    .populate({
      path: 'uploadedBy',
      select: publicUploaderSelect
    })
    .lean();

  return updatedBook;
};

const deleteBook = async ({ bookId, user }) => {
  const book = await Book.findById(bookId);

  if (!book) {
    throw new AppError('Book not found', 404);
  }

  ensureBookCanBeModified(user, book);

  await book.deleteOne();
};

module.exports = {
  listBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook
};
