const express = require('express');
const Joi = require('joi');
const notificationController = require('../controllers/notification.controller');
const authenticate = require('../middlewares/auth.middleware');
const { validate, validateRequest } = require('../middlewares/validate.middleware');

const router = express.Router();

const objectIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .message('ID must be a valid MongoDB ObjectId');

const notificationIdParamSchema = Joi.object({
  id: objectIdSchema.required()
});

const listNotificationsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100)
});

/**
 * @swagger
 * tags:
 *   - name: Notifications
 *     description: Current-user in-app notifications
 *
 * /notifications:
 *   get:
 *     summary: List current user's notifications
 *     description: Returns paginated notifications for the authenticated user.
 *     tags: [Notifications]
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
 *         description: Notifications retrieved successfully
 *       401:
 *         description: Missing or invalid token
 *
 * /notifications/{id}/read:
 *   patch:
 *     summary: Mark notification as read
 *     description: Marks one notification owned by the authenticated user as read.
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Notification marked as read successfully
 *       404:
 *         description: Notification not found
 *
 * /notifications/read-all:
 *   patch:
 *     summary: Mark all notifications as read
 *     description: Marks all unread notifications owned by the authenticated user as read.
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: All notifications marked as read successfully
 *
 * /notifications/{id}:
 *   delete:
 *     summary: Delete notification
 *     description: Deletes one notification owned by the authenticated user.
 *     tags: [Notifications]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Notification deleted successfully
 *       404:
 *         description: Notification not found
 */
router.get(
  '/',
  authenticate,
  validate(listNotificationsQuerySchema, 'query'),
  notificationController.getCurrentUserNotifications
);

router.patch(
  '/read-all',
  authenticate,
  notificationController.markAllNotificationsAsRead
);

router.patch(
  '/:id/read',
  authenticate,
  validateRequest({
    params: notificationIdParamSchema
  }),
  notificationController.markNotificationAsRead
);

router.delete(
  '/:id',
  authenticate,
  validate(notificationIdParamSchema, 'params'),
  notificationController.deleteNotification
);

module.exports = router;
