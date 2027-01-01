//Express 4 doesn't catch errors from async routes, so pass them to the error handler
const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

//Four parameters are required, this is how Express recognizes an error handler
const errorHandler = (err, req, res, next) => {
  if (res.headersSent) return next(err);

  if (err.name === "CastError" || err.name === "ValidationError") {
    return res.status(400).send("invalid_data");
  }

  console.error(err);
  res.status(err.status || 500).send("server_error");
};

module.exports = { asyncHandler, errorHandler };
