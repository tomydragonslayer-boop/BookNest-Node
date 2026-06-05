const Notification = require('../models/notification.model');
const AppError = require('../utils/AppError');
const { getPagination, getPaginationMetadata } = require('../utils/pagination');

const notificationSelect = 'recipient type message relatedBook relatedUser actionPath isRead createdAt';

const createNotification = async ({
  recipient,
  type,
  message,
  relatedBook = null,
  relatedUser = null,
  actionPath = null
}) => {
  const notification = await Notification.create({
    recipient,
    type,
    message,
    relatedBook,
    relatedUser,
    actionPath
  });

  const notificationResponse = await Notification.findById(notification._id)
    .select(notificationSelect)
    .lean();

  return notificationResponse;
};

const getNotificationsForUser = async (userId, query) => {
  const { skip, limit, page } = getPagination(query);
  const filter = {
    recipient: userId,
    createdAt: {
      $gte: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000)
    }
  };

  const notifications = await Notification.find(filter)
    .select(notificationSelect)
    .populate({
      path: 'relatedBook',
      select: 'title author coverImage'
    })
    .populate({
      path: 'relatedUser',
      select: 'firstName lastName profileImage'
    })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .lean();

  const totalItems = await Notification.countDocuments(filter);
  const pagination = getPaginationMetadata(totalItems, page, limit);

  return {
    notifications,
    pagination
  };
};

const markNotificationAsRead = async (notificationId, userId) => {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      recipient: userId
    },
    {
      isRead: true
    },
    {
      new: true
    }
  )
    .select(notificationSelect)
    .lean();

  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  return notification;
};

const markAllNotificationsAsRead = async (userId) => {
  const result = await Notification.updateMany(
    {
      recipient: userId,
      isRead: false
    },
    {
      isRead: true
    }
  );

  return {
    modifiedCount: result.modifiedCount
  };
};

const deleteNotification = async (notificationId, userId) => {
  const notification = await Notification.findOne({
    _id: notificationId,
    recipient: userId
  });

  if (!notification) {
    throw new AppError('Notification not found', 404);
  }

  await notification.deleteOne();
};

module.exports = {
  createNotification,
  getNotificationsForUser,
  markNotificationAsRead,
  markAllNotificationsAsRead,
  deleteNotification
};
