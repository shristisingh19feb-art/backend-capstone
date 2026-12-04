const router = require('express').Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { protect, authorize } = require('../middleware/auth');
const { asyncH, fail } = require('../utils/http');
const cascade = require('../utils/cascade');

router.use(protect, authorize('admin')); // every admin route is admin-only

router.get('/stats', asyncH(async (req, res) => {
  const [students, instructors, courses, published, enrollments] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'instructor' }),
    Course.countDocuments(),
    Course.countDocuments({ status: 'published' }),
    Enrollment.countDocuments(),
  ]);
  res.json({ students, instructors, courses, published, enrollments });
}));

router.get('/users', asyncH(async (req, res) => {
  res.json(await User.find().select('-passwordHash').sort('-createdAt'));
}));

// Activate / deactivate a user
router.put('/users/:id/toggle', asyncH(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, 'User not found');
  const user = await User.findById(req.params.id);
  if (!user) throw fail(404, 'User not found');
  if (user._id.equals(req.user._id)) throw fail(400, 'You cannot deactivate your own account');
  user.active = !user.active;
  await user.save();
  res.json({ _id: user._id, active: user.active });
}));

router.get('/courses', asyncH(async (req, res) => {
  res.json(await Course.find().select('-sections').populate('instructor', 'name email').sort('-createdAt'));
}));

// Activate / deactivate (hide) a course
router.put('/courses/:id/toggle', asyncH(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, 'Course not found');
  const c = await Course.findById(req.params.id);
  if (!c) throw fail(404, 'Course not found');
  c.active = !c.active;
  await c.save();
  res.json({ _id: c._id, active: c.active });
}));

router.delete('/courses/:id', asyncH(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw fail(404, 'Course not found');
  await cascade(req.params.id);
  res.json({ message: 'Course deleted' });
}));

module.exports = router;
