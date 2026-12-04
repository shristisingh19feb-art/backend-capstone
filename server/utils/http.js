// Wrap async route handlers so errors reach the central error handler
exports.asyncH = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
// Create an error carrying an HTTP status
exports.fail = (status, message) => {
  const e = new Error(message);
  e.status = status;
  return e;
};
