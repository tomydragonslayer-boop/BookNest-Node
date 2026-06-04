const express = require('express');
const readerController = require('../controllers/reader.controller');
const authenticate = require('../middlewares/auth.middleware');
const { validateRequest } = require('../middlewares/validate.middleware');
const {
  readerBookParamSchema,
  updateReadingProgressSchema
} = require('../validators/reader.validator');

const router = express.Router();

router.use(authenticate);

router.get(
  '/books/:bookId/file',
  validateRequest({
    params: readerBookParamSchema
  }),
  readerController.getReaderFile
);

router.get(
  '/books/:bookId',
  validateRequest({
    params: readerBookParamSchema
  }),
  readerController.getReaderBook
);

router.patch(
  '/books/:bookId/progress',
  validateRequest({
    params: readerBookParamSchema,
    body: updateReadingProgressSchema
  }),
  readerController.updateReadingProgress
);

module.exports = router;
