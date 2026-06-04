const notificationService = require('../services/notification.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendPaginatedSuccess, sendSuccess } = require('../utils/responseFormatter');

const getCurrentUserNotifications = asyncHandler(async (req, res) => {
  const { notifications, pagination } = await notificationService.getNotificationsForUser(
    req.user._id,
    req.query
  );

  return sendPaginatedSuccess(
    res,
    200,
    'Notifications retrieved successfully',
    notifications,
    pagination
  );
});

const markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationAsRead(req.params.id, req.user._id);

  return sendSuccess(res, 200, 'Notification marked as read successfully', notification);
});

const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllNotificationsAsRead(req.user._id);

  return sendSuccess(res, 200, 'All notifications marked as read successfully', result);
});

const deleteNotification = asyncHandler(async (req, res) => {
  await notificationService.deleteNotification(req.params.id, req.user._id);

  return sendSuccess(res, 200, 'Notification deleted successfully');
});

module.exports = {
  getCurrentUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification
};
