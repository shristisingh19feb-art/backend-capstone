const jwt = require('jsonwebtoken');
const User = require('../models/User');

const load = async (req) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return null;
  const decoded = jwt.verify(h.split(' ')[1], process.env.JWT_SECRET);
  return User.findById(decoded.id).select('-passwordHash');
};

exports.protect = async (req, res, next) => {
  try {
    const user = await load(req);
    if (!user) return res.status(401).json({ message: 'Not authorized, please log in' });
    if (!user.active) return res.status(403).json({ message: 'Your account has been deactivated' });
    req.user = user;
    next();
  } catch (e) {
    res.status(401).json({ message: 'Invalid or expired token' });
  }
};

// Sets req.user if a valid token is present, otherwise continues anonymously
exports.optionalAuth = async (req, res, next) => {
  try {
    const user = await load(req);
    if (user && user.active) req.user = user;
  } catch (e) { /* ignore */ }
  next();
};

exports.authorize = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ message: 'Forbidden: your role cannot do this' });
