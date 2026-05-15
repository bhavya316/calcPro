function notFound(req, res) {
  res.status(404).json({ message: 'Route not found.' });
}

function errorHandler(error, req, res, next) {
  const status = error.status || error.statusCode || 500;

  if (status >= 500) {
    console.error(error);
  }

  res.status(status).json({
    message: error.message || 'Something went wrong.',
    details: error.details
  });
}

module.exports = {
  notFound,
  errorHandler
};
