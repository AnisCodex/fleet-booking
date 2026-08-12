class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

// Any controller can `throw new AppError(400, 'message')` and this
// middleware turns it into a consistent JSON response. Unexpected errors
// (bugs, DB failures) are logged server-side but never leak details to the client.
// eslint-disable-next-line no-unused-vars -- Express requires 4 args to recognize this as an error handler
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }

  console.error(err);
  return res.status(500).json({ success: false, message: 'An unexpected error occurred' });
}

function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: 'Route not found' });
}

module.exports = { AppError, errorHandler, notFoundHandler };
