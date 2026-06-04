const Joi = require('joi');

const objectIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .message('ID must be a valid MongoDB ObjectId');

const createReadingListSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100).required().messages({
    'string.empty': 'Reading list name is required',
    'string.max': 'Reading list name must be at most 100 characters long',
    'any.required': 'Reading list name is required'
  }),
  description: Joi.string().trim().max(1000).allow('', null),
  isPublic: Joi.boolean()
});

const updateReadingListSchema = Joi.object({
  name: Joi.string().trim().min(1).max(100),
  description: Joi.string().trim().max(1000).allow('', null),
  isPublic: Joi.boolean()
})
  .min(1)
  .messages({
    'object.min': 'At least one field is required for update'
  });

const readingListIdParamSchema = Joi.object({
  id: objectIdSchema.required()
});

const readingListBookParamsSchema = Joi.object({
  id: objectIdSchema.required(),
  bookId: objectIdSchema.required()
});

const addBookToReadingListSchema = Joi.object({
  bookId: objectIdSchema.required().messages({
    'any.required': 'Book ID is required'
  })
});

const listReadingListsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100)
});

module.exports = {
  createReadingListSchema,
  updateReadingListSchema,
  readingListIdParamSchema,
  readingListBookParamsSchema,
  addBookToReadingListSchema,
  listReadingListsQuerySchema
};
