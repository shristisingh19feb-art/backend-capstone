const router = require('express').Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { asyncH, fail } = require('../utils/http');

const sign = (u) => jwt.sign({ id: u._id }, process.env.JWT_SECRET, { expiresIn: '7d' });
const pub = (u) => ({ _id: u._id, name: u.name, email: u.email, role: u.role, bio: u.bio, photo: u.photo });
const emailRx = /^\S+@\S+\.\S+$/;

// POST /api/auth/register
router.post('/register', asyncH(async (req, res) => {
  const { name, email, password, role } = req.body;
  if (!name || !name.trim()) throw fail(400, 'Name is required');
  if (!email || !emailRx.test(email)) throw fail(400, 'A valid email is required');
  if (!password || password.length < 6) throw fail(400, 'Password must be at least 6 characters');
  if (await User.findOne({ email: email.toLowerCase() })) throw fail(409, 'Email is already registered');
  // Admin accounts cannot be self-registered
  const safeRole = role === 'instructor' ? 'instructor' : 'student';
  const user = await User.create({ name, email, role: safeRole, passwordHash: await bcrypt.hash(password, 10) });
  res.status(201).json({ token: sign(user), user: pub(user) });
}));

// POST /api/auth/login
router.post('/login', asyncH(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) throw fail(400, 'Email and password are required');
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) throw fail(401, 'Invalid email or password');
  if (!user.active) throw fail(403, 'Your account has been deactivated');
  res.json({ token: sign(user), user: pub(user) });
}));

// GET /api/auth/me
router.get('/me', protect, (req, res) => res.json(pub(req.user)));

// PUT /api/auth/me  (profile update)
router.put('/me', protect, asyncH(async (req, res) => {
  const { name, bio, photo } = req.body;
  if (name !== undefined && !name.trim()) throw fail(400, 'Name cannot be empty');
  if (name !== undefined) req.user.name = name;
  if (bio !== undefined) req.user.bio = bio;
  if (photo !== undefined) req.user.photo = photo;
  await req.user.save();
  res.json(pub(req.user));
}));

// PUT /api/auth/password
router.put('/password', protect, asyncH(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) throw fail(400, 'New password must be at least 6 characters');
  const user = await User.findById(req.user._id);
  if (!(await bcrypt.compare(currentPassword || '', user.passwordHash))) throw fail(400, 'Current password is incorrect');
  user.passwordHash = await bcrypt.hash(newPassword, 10);
  await user.save();
  res.json({ message: 'Password updated' });
}));

module.exports = router;
