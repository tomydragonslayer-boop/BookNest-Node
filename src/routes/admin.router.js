const express = require('express');
const adminController = require('../controllers/admin.controller');
const authenticate = require('../middlewares/auth.middleware');
const requireAdmin = require('../middlewares/admin.middleware');
const { requireSuperAdmin } = require('../middlewares/admin.middleware');
const { validate, validateRequest } = require('../middlewares/validate.middleware');
const {
  idParamSchema,
  listQuerySchema,
  updateBookStatusSchema,
  updateUserRoleSchema,
  updateUserStatusSchema
} = require('../validators/admin.validator');

const router = express.Router();

/**
 * @swagger
 * tags:
 *   - name: Admin
 *     description: Admin-only moderation endpoints
 *
 * /admin/users:
 *   get:
 *     summary: List all users
 *     description: Returns paginated users. Requires admin role.
 *     tags: [Admin]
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
 *         description: Users retrieved successfully
 *       403:
 *         description: Admin role required
 *
 * /admin/users/{id}/status:
 *   patch:
 *     summary: Activate or deactivate user
 *     description: Updates a user's active status. Requires admin role.
 *     tags: [Admin]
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
 *             required: [isActive]
 *             properties:
 *               isActive: { type: boolean }
 *     responses:
 *       200:
 *         description: User status updated successfully
 *       404:
 *         description: User not found
 *
 * /admin/users/{id}:
 *   delete:
 *     summary: Delete user
 *     description: Deletes a user. Requires admin role.
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: User deleted successfully
 *       404:
 *         description: User not found
 *
 * /admin/books:
 *   get:
 *     summary: List all books
 *     description: Returns paginated books, including unpublished books. Requires admin role.
 *     tags: [Admin]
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
 *         description: Books retrieved successfully
 *       403:
 *         description: Admin role required
 *
 * /admin/books/{id}/status:
 *   patch:
 *     summary: Publish or unpublish book
 *     description: Updates a book's published status. Requires admin role.
 *     tags: [Admin]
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
 *             required: [isPublished]
 *             properties:
 *               isPublished: { type: boolean }
 *     responses:
 *       200:
 *         description: Book status updated successfully
 *       404:
 *         description: Book not found
 */
router.use(authenticate);
router.use(requireAdmin);

router.get(
  '/activity',
  adminController.getActivity
);

router.get(
  '/users',
  validate(listQuerySchema, 'query'),
  adminController.listUsers
);

router.patch(
  '/users/:id/status',
  validateRequest({
    params: idParamSchema,
    body: updateUserStatusSchema
  }),
  adminController.updateUserStatus
);

router.patch(
  '/users/:id/role',
  requireSuperAdmin,
  validateRequest({
    params: idParamSchema,
    body: updateUserRoleSchema
  }),
  adminController.updateUserRole
);

router.get(
  '/users/:id/activity',
  validate(idParamSchema, 'params'),
  adminController.getUserActivity
);

router.delete(
  '/users/:id',
  validate(idParamSchema, 'params'),
  adminController.deleteUser
);

router.get(
  '/books',
  validate(listQuerySchema, 'query'),
  adminController.listBooks
);

router.patch(
  '/books/:id/status',
  validateRequest({
    params: idParamSchema,
    body: updateBookStatusSchema
  }),
  adminController.updateBookStatus
);

router.delete(
  '/books/:id',
  validate(idParamSchema, 'params'),
  adminController.deleteBook
);

router.delete(
  '/reviews/:id',
  validate(idParamSchema, 'params'),
  adminController.deleteReview
);

module.exports = router;
