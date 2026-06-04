const Joi = require('joi');

const objectIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .message('ID must be a valid MongoDB ObjectId');

const readerBookParamSchema = Joi.object({
  bookId: objectIdSchema.required()
});

const updateReadingProgressSchema = Joi.object({
  progressPercent: Joi.number().min(0).max(100),
  currentPage: Joi.number().integer().min(1),
  location: Joi.string().trim().max(500).allow('', null)
})
  .min(1)
  .messages({
    'object.min': 'At least one progress field is required'
  });

module.exports = {
  readerBookParamSchema,
  updateReadingProgressSchema
};
