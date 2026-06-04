const express = require('express');
const authRouter = require('./auth.router');
const userRouter = require('./user.router');
const bookRouter = require('./book.router');
const reviewRouter = require('./review.router');
const commentRouter = require('./comment.router');
const bookmarkRouter = require('./bookmark.router');
const readingListRouter = require('./readingList.router');
const notificationRouter = require('./notification.router');
const adminRouter = require('./admin.router');
const readerRouter = require('./reader.router');
const { sendSuccess } = require('../utils/responseFormatter');

const router = express.Router();

/**
 * @swagger
 * /:
 *   get:
 *     summary: API root
 *     description: Returns a basic API v1 health message.
 *     tags: [System]
 *     responses:
 *       200:
 *         description: API v1 is running
 */
router.get('/', (req, res) => {
  return sendSuccess(res, 200, 'BookNest API v1 is running', {
    version: '1.0.0'
  });
});

router.use('/auth', authRouter);
router.use('/users', userRouter);
router.use('/books', bookRouter);
router.use(reviewRouter);
router.use(commentRouter);
router.use('/bookmarks', bookmarkRouter);
router.use('/reading-lists', readingListRouter);
router.use('/notifications', notificationRouter);
router.use('/reader', readerRouter);
router.use('/admin', adminRouter);

module.exports = router;
