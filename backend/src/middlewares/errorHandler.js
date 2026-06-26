import logger from '../utils/logger.js';

const errorHandler = (err, req, res, next) => {
  err.statusCode = err.statusCode || 500;
  err.status = err.status || 'error';

  // Log error
  if (err.statusCode === 500) {
    logger.error(`[500 Server Error] ${err.stack}`);
  } else {
    logger.warn(`[${err.statusCode} Operational Error] ${err.message}`);
  }

  // Response payload
  const responsePayload = {
    status: err.status,
    message: err.message,
  };

  // Include stack trace only in development
  if (process.env.NODE_ENV === 'development' || !process.env.NODE_ENV) {
    responsePayload.stack = err.stack;
  }

  res.status(err.statusCode).json(responsePayload);
};

export default errorHandler;
