const { AppError } = require('../utils/errors');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    error: {
      message: 'المسار المطلوب غير موجود',
    },
  });
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      error: {
        message: error.message,
        details: error.details,
      },
    });
  }

  console.error('خطأ غير متوقع:', error);

  return res.status(500).json({
    success: false,
    error: {
      message: 'حدث خطأ في الخادم',
    },
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
