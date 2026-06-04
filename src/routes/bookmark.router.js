const express = require('express');
const bookmarkController = require('../controllers/bookmark.controller');
const authenticate = require('../middlewares/auth.middleware');
const { validate, validateRequest } = require('../middlewares/validate.middleware');
const {
  bookmarkBookParamSchema,
  createBookmarkSchema,
  listBookmarksQuerySchema
} = require('../validators/bookmark.validator');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Bookmarks
 *     description: Current-user saved books
 *
 * /bookmarks:
 *   get:
 *     summary: List current user's bookmarks
 *     description: Returns paginated bookmarks for the authenticated user.
 *     tags: [Bookmarks]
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
 *         description: Bookmarks retrieved successfully
 *       401:
 *         description: Missing or invalid token
 *   post:
 *     summary: Add bookmark
 *     description: Saves a published book to the authenticated user's bookmarks.
 *     tags: [Bookmarks]
 *     security:
 *       - bearerAuth: []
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
 *       201:
 *         description: Bookmark added successfully
 *       404:
 *         description: Book not found
 *       409:
 *         description: Book already bookmarked
 *
 * /bookmarks/{bookId}:
 *   delete:
 *     summary: Remove bookmark
 *     description: Removes a book from the authenticated user's bookmarks.
 *     tags: [Bookmarks]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Bookmark removed successfully
 *       404:
 *         description: Bookmark not found
 */
router.get(
  '/',
  authenticate,
  validate(listBookmarksQuerySchema, 'query'),
  bookmarkController.getCurrentUserBookmarks
);

router.post(
  '/',
  authenticate,
  validate(createBookmarkSchema),
  bookmarkController.addBookmark
);

router.delete(
  '/:bookId',
  authenticate,
  validateRequest({
    params: bookmarkBookParamSchema
  }),
  bookmarkController.removeBookmark
);

module.exports = router;
