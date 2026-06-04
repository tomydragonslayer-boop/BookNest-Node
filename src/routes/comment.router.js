const express = require('express');
const commentController = require('../controllers/comment.controller');
const authenticate = require('../middlewares/auth.middleware');
const { validate, validateRequest } = require('../middlewares/validate.middleware');
const {
  bookCommentParamsSchema,
  commentIdParamSchema,
  createCommentSchema,
  listCommentsQuerySchema,
  updateCommentSchema
} = require('../validators/comment.validator');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Comments
 *     description: Book comments and threaded replies
 *
 * /books/{bookId}/comments:
 *   get:
 *     summary: List top-level comments for a book
 *     description: Returns paginated top-level comments for a published book.
 *     tags: [Comments]
 *     parameters:
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100 }
 *     responses:
 *       200:
 *         description: Comments retrieved successfully
 *       404:
 *         description: Book not found
 *   post:
 *     summary: Create comment
 *     description: Creates a top-level comment for a book.
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: bookId
 *         required: true
 *         schema: { type: string }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [text]
 *             properties:
 *               text: { type: string }
 *     responses:
 *       201:
 *         description: Comment created successfully
 *       401:
 *         description: Missing or invalid token
 *
 * /comments/{id}/replies:
 *   get:
 *     summary: List replies to a comment
 *     description: Returns paginated replies to a comment.
 *     tags: [Comments]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: page
 *         schema: { type: integer, minimum: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, minimum: 1, maximum: 100 }
 *     responses:
 *       200:
 *         description: Replies retrieved successfully
 *       404:
 *         description: Comment not found
 *   post:
 *     summary: Reply to a comment
 *     description: Creates a reply under an existing comment.
 *     tags: [Comments]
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
 *             required: [text]
 *             properties:
 *               text: { type: string }
 *     responses:
 *       201:
 *         description: Reply created successfully
 *       401:
 *         description: Missing or invalid token
 *
 * /comments/{id}:
 *   patch:
 *     summary: Update own comment
 *     description: Updates a non-deleted comment owned by the authenticated user.
 *     tags: [Comments]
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
 *             required: [text]
 *             properties:
 *               text: { type: string }
 *     responses:
 *       200:
 *         description: Comment updated successfully
 *       403:
 *         description: Not allowed to update this comment
 *       404:
 *         description: Comment not found
 *   delete:
 *     summary: Soft delete comment
 *     description: Soft deletes a comment. Owners and admins may delete comments.
 *     tags: [Comments]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Comment deleted successfully
 *       403:
 *         description: Not allowed to delete this comment
 *       404:
 *         description: Comment not found
 */
router.get(
  '/books/:bookId/comments',
  validateRequest({
    params: bookCommentParamsSchema,
    query: listCommentsQuerySchema
  }),
  commentController.getTopLevelCommentsForBook
);

router.post(
  '/books/:bookId/comments',
  authenticate,
  validateRequest({
    params: bookCommentParamsSchema,
    body: createCommentSchema
  }),
  commentController.createComment
);

router.get(
  '/comments/:id/replies',
  validateRequest({
    params: commentIdParamSchema,
    query: listCommentsQuerySchema
  }),
  commentController.getRepliesForComment
);

router.post(
  '/comments/:id/replies',
  authenticate,
  validateRequest({
    params: commentIdParamSchema,
    body: createCommentSchema
  }),
  commentController.replyToComment
);

router.patch(
  '/comments/:id',
  authenticate,
  validateRequest({
    params: commentIdParamSchema,
    body: updateCommentSchema
  }),
  commentController.updateComment
);

router.delete(
  '/comments/:id',
  authenticate,
  validate(commentIdParamSchema, 'params'),
  commentController.deleteComment
);

module.exports = router;
