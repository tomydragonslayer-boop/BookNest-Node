const bookService = require('../services/book.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendPaginatedSuccess, sendSuccess } = require('../utils/responseFormatter');

const listBooks = asyncHandler(async (req, res) => {
  const { books, pagination } = await bookService.listBooks(req.query);

  return sendPaginatedSuccess(res, 200, 'Books retrieved successfully', books, pagination);
});

const getBookById = asyncHandler(async (req, res) => {
  const book = await bookService.getBookById(req.params.id);

  return sendSuccess(res, 200, 'Book retrieved successfully', book);
});

const createBook = asyncHandler(async (req, res) => {
  const book = await bookService.createBook({
    payload: req.body,
    files: req.files,
    user: req.user
  });

  return sendSuccess(res, 201, 'Book created successfully', book);
});

const updateBook = asyncHandler(async (req, res) => {
  const book = await bookService.updateBook({
    bookId: req.params.id,
    payload: req.body,
    user: req.user
  });

  return sendSuccess(res, 200, 'Book updated successfully', book);
});

const deleteBook = asyncHandler(async (req, res) => {
  await bookService.deleteBook({
    bookId: req.params.id,
    user: req.user
  });

  return sendSuccess(res, 200, 'Book deleted successfully');
});

module.exports = {
  listBooks,
  getBookById,
  createBook,
  updateBook,
  deleteBook
};
