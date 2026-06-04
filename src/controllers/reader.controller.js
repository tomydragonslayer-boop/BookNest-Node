const readerService = require('../services/reader.service');
const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/responseFormatter');

const getReaderBook = asyncHandler(async (req, res) => {
  const readerPayload = await readerService.getReaderBook({
    bookId: req.params.bookId,
    userId: req.user._id
  });

  return sendSuccess(res, 200, 'Reader book retrieved successfully', readerPayload);
});

const updateReadingProgress = asyncHandler(async (req, res) => {
  const progress = await readerService.updateReadingProgress({
    bookId: req.params.bookId,
    userId: req.user._id,
    payload: req.body
  });

  return sendSuccess(res, 200, 'Reading progress saved successfully', progress);
});

const getReaderFile = asyncHandler(async (req, res) => {
  const file = await readerService.getReaderFile(req.params.bookId);

  res.setHeader('Content-Type', file.contentType);
  res.setHeader('Content-Disposition', `inline; filename="${file.fileName}"`);
  res.setHeader('Cache-Control', 'private, max-age=300');

  return res.status(200).send(file.buffer);
});

module.exports = {
  getReaderBook,
  updateReadingProgress,
  getReaderFile
};
