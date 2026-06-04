const express = require('express');
const bookController = require('../controllers/book.controller');
const authenticate = require('../middlewares/auth.middleware');
const { uploadBookAssets, validateBookUploadSizes } = require('../middlewares/upload.middleware');
const { validate, validateRequest } = require('../middlewares/validate.middleware');
const {
  bookIdParamSchema,
  createBookSchema,
  listBooksQuerySchema,
  updateBookSchema
} = require('../validators/book.validator');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Books
 *     description: Book discovery, upload, and management
 *
 * /books:
 *   get:
 *     summary: List books
 *     description: Returns paginated, searchable, filterable published books.
 *     tags: [Books]
 *     parameters:
 *       - in: query
 *         name: q
 *         schema: { type: string }
 *         description: Full-text search query.
 *       - in: query
 *         name: genre
 *         schema: { type: string }
 *       - in: query
 *         name: tag
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100 }
 *       - in: query
 *         name: sortBy
 *         schema: { type: string, enum: [createdAt, title, author, averageRating, reviewCount] }
 *       - in: query
 *         name: sortOrder
 *         schema: { type: string, enum: [asc, desc] }
 *     responses:
 *       200:
 *         description: Books retrieved successfully
 *       400:
 *         description: Validation failed
 *   post:
 *     summary: Upload a book
 *     description: Creates a user-uploaded book with a PDF/EPUB file and optional cover image.
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [title, author, bookFile]
 *             properties:
 *               title: { type: string }
 *               author: { type: string }
 *               description: { type: string }
 *               genres:
 *                 oneOf:
 *                   - type: string
 *                   - type: array
 *                     items: { type: string }
 *               tags:
 *                 oneOf:
 *                   - type: string
 *                   - type: array
 *                     items: { type: string }
 *               bookFile:
 *                 type: string
 *                 format: binary
 *               coverImage:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Book created successfully
 *       400:
 *         description: Validation or upload failure
 *       401:
 *         description: Missing or invalid token
 *
 * /books/{id}:
 *   get:
 *     summary: Get a book
 *     description: Returns one published book by ID.
 *     tags: [Books]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Book retrieved successfully
 *       404:
 *         description: Book not found
 *   patch:
 *     summary: Update a book
 *     description: Updates a book. Only the owner or an admin may update it.
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               author: { type: string }
 *               description: { type: string }
 *               genres: { type: array, items: { type: string } }
 *               tags: { type: array, items: { type: string } }
 *               isPublished: { type: boolean }
 *     responses:
 *       200:
 *         description: Book updated successfully
 *       403:
 *         description: Not allowed to update this book
 *       404:
 *         description: Book not found
 *   delete:
 *     summary: Delete a book
 *     description: Deletes a book. Only the owner or an admin may delete it.
 *     tags: [Books]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Book deleted successfully
 *       403:
 *         description: Not allowed to delete this book
 *       404:
 *         description: Book not found
 */
router.get(
  '/',
  validate(listBooksQuerySchema, 'query'),
  bookController.listBooks
);

router.post(
  '/',
  authenticate,
  uploadBookAssets,
  validateBookUploadSizes,
  validate(createBookSchema),
  bookController.createBook
);

router.get(
  '/:id',
  validate(bookIdParamSchema, 'params'),
  bookController.getBookById
);

router.patch(
  '/:id',
  authenticate,
  validateRequest({
    params: bookIdParamSchema,
    body: updateBookSchema
  }),
  bookController.updateBook
);

router.delete(
  '/:id',
  authenticate,
  validate(bookIdParamSchema, 'params'),
  bookController.deleteBook
);

module.exports = router;
