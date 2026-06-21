/**
 * Error handling middleware
 */
const config = require('../config');

// 404 handler
function notFound(req, res, next) {
  res.status(404).render('public/error', {
    title: 'Page Not Found',
    message: 'The page you are looking for does not exist or has been moved.',
    statusCode: 404,
  });
}

// Global error handler
function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  const statusCode = err.status || 500;
  const message = config.env === 'production'
    ? 'Something went wrong. Please try again later.'
    : err.message;

  // Handle CSRF token errors
  if (err.code === 'EBADCSRFTOKEN') {
    return res.status(403).render('public/error', {
      title: 'Invalid Form Submission',
      message: 'Your form submission was invalid. Please try again.',
      statusCode: 403,
    });
  }

  res.status(statusCode).render('public/error', {
    title: 'Error',
    message,
    statusCode,
  });
}

module.exports = { notFound, errorHandler };
