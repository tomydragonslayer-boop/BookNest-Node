const express = require('express');
const reviewController = require('../controllers/review.controller');
const authenticate = require('../middlewares/auth.middleware');
const { validate, validateRequest } = require('../middlewares/validate.middleware');
const {
  bookReviewParamsSchema,
  createReviewSchema,
  listReviewsQuerySchema,
  reviewIdParamSchema,
  updateReviewSchema
} = require('../validators/review.validator');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Reviews
 *     description: Book reviews and rating aggregation
 *
 * /books/{bookId}/reviews:
 *   get:
 *     summary: List reviews for a book
 *     description: Returns paginated reviews for a published book.
 *     tags: [Reviews]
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
 *         description: Reviews retrieved successfully
 *       404:
 *         description: Book not found
 *   post:
 *     summary: Create review
 *     description: Creates one review for a book by the authenticated user.
 *     tags: [Reviews]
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
 *             required: [rating, text]
 *             properties:
 *               rating: { type: integer, minimum: 1, maximum: 5 }
 *               text: { type: string }
 *     responses:
 *       201:
 *         description: Review created successfully
 *       401:
 *         description: Missing or invalid token
 *       409:
 *         description: Duplicate review
 *
 * /reviews/{id}:
 *   patch:
 *     summary: Update own review
 *     description: Updates a review owned by the authenticated user.
 *     tags: [Reviews]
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
 *               rating: { type: integer, minimum: 1, maximum: 5 }
 *               text: { type: string }
 *     responses:
 *       200:
 *         description: Review updated successfully
 *       403:
 *         description: Not allowed to update this review
 *       404:
 *         description: Review not found
 *   delete:
 *     summary: Delete review
 *     description: Deletes a review. Owners and admins may delete reviews.
 *     tags: [Reviews]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Review deleted successfully
 *       403:
 *         description: Not allowed to delete this review
 *       404:
 *         description: Review not found
 */
router.get(
  '/books/:bookId/reviews',
  validateRequest({
    params: bookReviewParamsSchema,
    query: listReviewsQuerySchema
  }),
  reviewController.getReviewsForBook
);

router.post(
  '/books/:bookId/reviews',
  authenticate,
  validateRequest({
    params: bookReviewParamsSchema,
    body: createReviewSchema
  }),
  reviewController.createReview
);

router.patch(
  '/reviews/:id',
  authenticate,
  validateRequest({
    params: reviewIdParamSchema,
    body: updateReviewSchema
  }),
  reviewController.updateReview
);

router.delete(
  '/reviews/:id',
  authenticate,
  validate(reviewIdParamSchema, 'params'),
  reviewController.deleteReview
);

module.exports = router;
