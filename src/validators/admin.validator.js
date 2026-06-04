const Joi = require('joi');

const objectIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .message('ID must be a valid MongoDB ObjectId');

const idParamSchema = Joi.object({
  id: objectIdSchema.required()
});

const listQuerySchema = Joi.object({
  page: Joi.number().integer().min(1),
  limit: Joi.number().integer().min(1).max(100)
});

const updateUserStatusSchema = Joi.object({
  isActive: Joi.boolean().required().messages({
    'any.required': 'User active status is required'
  })
});

const updateBookStatusSchema = Joi.object({
  isPublished: Joi.boolean().required().messages({
    'any.required': 'Book published status is required'
  })
});

module.exports = {
  idParamSchema,
  listQuerySchema,
  updateUserStatusSchema,
  updateBookStatusSchema
};
