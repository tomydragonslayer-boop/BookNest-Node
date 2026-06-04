const Joi = require('joi');
const { passwordSchema } = require('./auth.validator');

const objectIdSchema = Joi.string()
  .pattern(/^[0-9a-fA-F]{24}$/)
  .message('ID must be a valid MongoDB ObjectId');

const userIdParamSchema = Joi.object({
  id: objectIdSchema.required()
});

const updateProfileSchema = Joi.object({
  firstName: Joi.string().trim().min(2).max(50),
  lastName: Joi.string().trim().min(2).max(50),
  email: Joi.string().trim().lowercase().email()
})
  .min(1)
  .messages({
    'object.min': 'At least one profile field is required for update'
  });

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required().messages({
    'string.empty': 'Current password is required',
    'any.required': 'Current password is required'
  }),
  newPassword: passwordSchema
});

module.exports = {
  userIdParamSchema,
  updateProfileSchema,
  changePasswordSchema
};
