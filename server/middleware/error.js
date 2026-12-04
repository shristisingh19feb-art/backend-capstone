module.exports = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Server error';
  if (err.name === 'ValidationError') { status = 400; message = Object.values(err.errors).map((e) => e.message).join(', '); }
  if (err.name === 'CastError') { status = 404; message = 'Record not found'; }
  if (err.code === 11000) { status = 409; message = 'Duplicate entry already exists'; }
  if (status === 500) console.error(err);
  res.status(status).json({ message });
};
