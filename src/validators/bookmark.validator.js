const Joi = require('joi');

const objectIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .message('ID must be a valid MongoDB ObjectId');

const createBookmarkSchema = Joi.object({
  bookId: objectIdSchema.required().messages({
    'any.required': 'Book ID is required'
  })
});

const bookmarkBookParamSchema = Joi.object({
  bookId: objectIdSchema.required()
});

const listBookmarksQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100)
});

module.exports = {
  createBookmarkSchema,
  bookmarkBookParamSchema,
  listBookmarksQuerySchema
};
