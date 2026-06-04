const Joi = require('joi');

const objectIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .message('ID must be a valid MongoDB ObjectId');

const stringListSchema = Joi.alternatives().try(
  Joi.array().items(Joi.string().trim().min(1).max(80)).max(25),
  Joi.string().trim().min(1).max(1000)
);

const createBookSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200).required().messages({
    'string.empty': 'Title is required',
    'any.required': 'Title is required'
  }),
  author: Joi.string().trim().min(1).max(120).required().messages({
    'string.empty': 'Author is required',
    'any.required': 'Author is required'
  }),
  description: Joi.string().trim().max(5000).allow('', null),
  genres: stringListSchema.optional(),
  tags: stringListSchema.optional()
});

const updateBookSchema = Joi.object({
  title: Joi.string().trim().min(1).max(200),
  author: Joi.string().trim().min(1).max(120),
  description: Joi.string().trim().max(5000).allow('', null),
  genres: stringListSchema.optional(),
  tags: stringListSchema.optional(),
  isPublished: Joi.boolean()
})
  .min(1)
  .messages({
    'object.min': 'At least one field is required for update'
  });

const bookIdParamSchema = Joi.object({
  id: objectIdSchema.required()
});

const listBooksQuerySchema = Joi.object({
  q: Joi.string().trim().min(1).max(120),
  genre: Joi.string().trim().min(1).max(80),
  tag: Joi.string().trim().min(1).max(80),
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100),
  sortBy: Joi.string().valid('createdAt', 'title', 'author', 'averageRating', 'reviewCount'),
  sortOrder: Joi.string().valid('asc', 'desc'),
  includeExternal: Joi.boolean(),
  externalLimit: Joi.number().integer().min(0).max(40)
});

module.exports = {
  createBookSchema,
  updateBookSchema,
  bookIdParamSchema,
  listBooksQuerySchema
};
