const express = require('express');
const readingListController = require('../controllers/readingList.controller');
const authenticate = require('../middlewares/auth.middleware');
const { validate, validateRequest } = require('../middlewares/validate.middleware');
const {
  addBookToReadingListSchema,
  createReadingListSchema,
  listReadingListsQuerySchema,
  readingListBookParamsSchema,
  readingListIdParamSchema,
  updateReadingListSchema
} = require('../validators/readingList.validator');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Reading Lists
 *     description: User-owned reading lists
 *
 * /reading-lists:
 *   get:
 *     summary: List current user's reading lists
 *     description: Returns paginated reading lists owned by the authenticated user.
 *     tags: [Reading Lists]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100 }
 *     responses:
 *       200:
 *         description: Reading lists retrieved successfully
 *       401:
 *         description: Missing or invalid token
 *   post:
 *     summary: Create reading list
 *     description: Creates a reading list for the authenticated user.
 *     tags: [Reading Lists]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name]
 *             properties:
 *               name: { type: string }
 *               description: { type: string }
 *               isPublic: { type: boolean }
 *     responses:
 *       201:
 *         description: Reading list created successfully
 *
 * /reading-lists/{id}:
 *   get:
 *     summary: Get reading list
 *     description: Returns a public reading list or a private list owned by the authenticated user.
 *     tags: [Reading Lists]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Reading list retrieved successfully
 *       403:
 *         description: Private reading list
 *       404:
 *         description: Reading list not found
 *   patch:
 *     summary: Update reading list
 *     description: Updates a reading list owned by the authenticated user.
 *     tags: [Reading Lists]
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
 *               name: { type: string }
 *               description: { type: string }
 *               isPublic: { type: boolean }
 *     responses:
 *       200:
 *         description: Reading list updated successfully
 *       403:
 *         description: Not allowed to update this list
 *   delete:
 *     summary: Delete reading list
 *     description: Deletes a reading list owned by the authenticated user.
 *     tags: [Reading Lists]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Reading list deleted successfully
 *
 * /reading-lists/{id}/books:
 *   post:
 *     summary: Add book to reading list
 *     description: Adds a published book to a reading list owned by the authenticated user.
 *     tags: [Reading Lists]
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
 *             required: [bookId]
 *             properties:
 *               bookId: { type: string }
 *     responses:
 *       200:
 *         description: Book added to reading list successfully
 *       409:
 *         description: Book already in reading list
 *
 * /reading-lists/{id}/books/{bookId}:
 *   delete:
 *     summary: Remove book from reading list
 *     description: Removes a book from a reading list owned by the authenticated user.
 *     tags: [Reading Lists]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Book removed from reading list successfully
 *       404:
 *         description: List or book entry not found
 */
router.get(
  '/',
  authenticate,
  validate(listReadingListsQuerySchema, 'query'),
  readingListController.getCurrentUserReadingLists
);

router.post(
  '/',
  authenticate,
  validate(createReadingListSchema),
  readingListController.createReadingList
);

router.get(
  '/:id',
  validate(readingListIdParamSchema, 'params'),
  readingListController.getReadingListById
);

router.patch(
  '/:id',
  authenticate,
  validateRequest({
    params: readingListIdParamSchema,
    body: updateReadingListSchema
  }),
  readingListController.updateReadingList
);

router.delete(
  '/:id',
  authenticate,
  validate(readingListIdParamSchema, 'params'),
  readingListController.deleteReadingList
);

router.post(
  '/:id/books',
  authenticate,
  validateRequest({
    params: readingListIdParamSchema,
    body: addBookToReadingListSchema
  }),
  readingListController.addBookToReadingList
);

router.delete(
  '/:id/books/:bookId',
  authenticate,
  validate(readingListBookParamsSchema, 'params'),
  readingListController.removeBookFromReadingList
);

module.exports = router;
