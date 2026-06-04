const Joi = require('joi');

const objectIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .message('ID must be a valid MongoDB ObjectId');

const createReviewSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5).required().messages({
    'number.base': 'Rating must be a number',
    'number.integer': 'Rating must be a whole number',
    'number.min': 'Rating must be at least 1',
    'number.max': 'Rating must be at most 5',
    'any.required': 'Rating is required'
  }),
  text: Joi.string().trim().min(1).max(3000).required().messages({
    'string.empty': 'Review text is required',
    'string.max': 'Review text must be at most 3000 characters long',
    'any.required': 'Review text is required'
  })
});

const updateReviewSchema = Joi.object({
  rating: Joi.number().integer().min(1).max(5),
  text: Joi.string().trim().min(1).max(3000)
})
  .min(1)
  .messages({
    'object.min': 'At least one field is required for update'
  });

const bookReviewParamsSchema = Joi.object({
  bookId: objectIdSchema.required()
});

const reviewIdParamSchema = Joi.object({
  id: objectIdSchema.required()
});

const listReviewsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100)
});

module.exports = {
  createReviewSchema,
  updateReviewSchema,
  bookReviewParamsSchema,
  reviewIdParamSchema,
  listReviewsQuerySchema
};
