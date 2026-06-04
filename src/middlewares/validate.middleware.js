const AppError = require('../utils/AppError');

const formatJoiErrors = (details) => {
  return details.map((detail) => ({
    field: detail.path.join('.'),
    message: detail.message.replace(/"/g, '')
  }));
};

const validate = (schema, source = 'body') => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req[source], {
      abortEarly: false,
      convert: true,
      stripUnknown: true
    });

    if (error) {
      next(new AppError('Validation failed', 400, formatJoiErrors(error.details)));
      return;
    }

    req[source] = value;
    next();
  };
};

const validateRequest = (schemas) => {
  return (req, res, next) => {
    const sources = ['params', 'query', 'body'];

    for (const source of sources) {
      if (!schemas[source]) {
        continue;
      }

      const { error, value } = schemas[source].validate(req[source], {
        abortEarly: false,
        convert: true,
        stripUnknown: true
      });

      if (error) {
        next(new AppError('Validation failed', 400, formatJoiErrors(error.details)));
        return;
      }

      req[source] = value;
    }

    next();
  };
};

module.exports = {
  validate,
  validateRequest
};
