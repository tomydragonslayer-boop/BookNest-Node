const Joi = require('joi');

const objectIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .message('ID must be a valid MongoDB ObjectId');

const createCommentSchema = Joi.object({
  text: Joi.string().trim().min(1).max(2000).required().messages({
    'string.empty': 'Comment text is required',
    'string.max': 'Comment text must be at most 2000 characters long',
    'any.required': 'Comment text is required'
  })
});

const updateCommentSchema = Joi.object({
  text: Joi.string().trim().min(1).max(2000).required().messages({
    'string.empty': 'Comment text is required',
    'string.max': 'Comment text must be at most 2000 characters long',
    'any.required': 'Comment text is required'
  })
});

const bookCommentParamsSchema = Joi.object({
  bookId: objectIdSchema.required()
});

const commentIdParamSchema = Joi.object({
  id: objectIdSchema.required()
});

const listCommentsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100)
});

module.exports = {
  createCommentSchema,
  updateCommentSchema,
  bookCommentParamsSchema,
  commentIdParamSchema,
  listCommentsQuerySchema
};
