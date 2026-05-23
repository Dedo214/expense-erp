const logger = require('../utils/logger');

class AppError extends Error {
  constructor(message, statusCode, errorCode) {
    super(message);
    this.statusCode = statusCode;
    this.errorCode = errorCode || 'UNKNOWN_ERROR';
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

const errorHandler = (err, req, res, next) => {
  logger.error('Error caught by handler', {
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    ip: req.ip,
  });

  if (err.isOperational) {
    return res.status(err.statusCode).json({
      error: err.errorCode,
      message: err.message,
    });
  }

  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'VALIDATION_ERROR',
      message: 'بيانات غير صالحة',
    });
  }

  if (err.code === '23505') {
    return res.status(409).json({
      error: 'DUPLICATE_ENTRY',
      message: 'هذه البيانات موجودة مسبقاً',
    });
  }

  if (err.code === '23503') {
    return res.status(400).json({
      error: 'FOREIGN_KEY_VIOLATION',
      message: 'المرجع غير موجود',
    });
  }

  return res.status(500).json({
    error: 'INTERNAL_ERROR',
    message: process.env.NODE_ENV === 'production'
      ? 'حدث خطأ داخلي في الخادم'
      : err.message,
  });
};

const notFoundHandler = (req, res, next) => {
  res.status(404).json({
    error: 'NOT_FOUND',
    message: `المسار ${req.originalUrl} غير موجود`,
  });
};

module.exports = { AppError, errorHandler, notFoundHandler };
