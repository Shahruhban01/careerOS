import AppError from '../utils/AppError.js';

const validate = (schema, property = 'body') => (req, res, next) => {
  const { value, error } = schema.validate(req[property], {
    abortEarly: false,
    allowUnknown: true,
    stripUnknown: true,
  });

  if (error) {
    const errorMessage = error.details.map((detail) => detail.message).join(', ');
    return next(new AppError(errorMessage, 400));
  }

  req[property] = value;
  next();
};

export default validate;
