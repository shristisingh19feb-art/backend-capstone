const router = require('express').Router();
const Course = require('../models/Course');
const User = require('../models/User');
const Enrollment = require('../models/Enrollment');
const { protect, optionalAuth, authorize } = require('../middleware/auth');
const { asyncH, fail } = require('../utils/http');
const { getCourse, assertStaff, assertAccess } = require('../utils/access');
const cascade = require('../utils/cascade');
const notify = require('../utils/notify');

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/courses?search=&category=&page=   (public catalogue)
router.get('/', asyncH(async (req, res) => {
  const { search = '', category = '' } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = 9;
  const q = { status: 'published', active: true };
  if (category) q.category = new RegExp(`^${esc(category)}$`, 'i');
  if (search) {
    const rx = new RegExp(esc(search), 'i');
    const teachers = await User.find({ name: rx, role: 'instructor' }).select('_id');
    q.$or = [{ title: rx }, { description: rx }, { instructor: { $in: teachers.map((t) => t._id) } }];
  }
  const total = await Course.countDocuments(q);
  const courses = await Course.find(q).select('-sections').populate('instructor', 'name')
    .sort('-createdAt').skip((page - 1) * limit).limit(limit);
  const categories = await Course.distinct('category', { status: 'published', active: true });
  res.json({ courses, page, pages: Math.ceil(total / limit), total, categories });
}));

// GET /api/courses/mine   (instructor's own courses)
router.get('/mine', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const courses = await Course.find({ instructor: req.user._id }).select('-sections').sort('-createdAt');
  const counts = await Enrollment.aggregate([{ $match: { course: { $in: courses.map((c) => c._id) } } }, { $group: { _id: '$course', n: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json(courses.map((c) => ({ ...c.toObject(), students: map[String(c._id)] || 0 })));
}));

// GET /api/courses/:id   (public details; lesson resources hidden unless owner/admin)
router.get('/:id', optionalAuth, asyncH(async (req, res) => {
  const course = await getCourse(req.params.id);
  await course.populate('instructor', 'name bio');
  const staff = !!req.user && (req.user.role === 'admin' || course.instructor._id.equals(req.user._id));
  const visible = course.status === 'published' && course.active;
  if (!visible && !staff) throw fail(404, 'Course not found');
  const obj = course.toObject();
  if (!staff) {
    obj.sections = obj.sections.map((s) => ({ _id: s._id, title: s.title, lessons: s.lessons.map((l) => ({ _id: l._id, title: l.title, type: l.type })) }));
  }
  res.json(obj);
}));

// GET /api/courses/:id/learn   (full content for enrolled students / staff)
router.get('/:id/learn', protect, asyncH(async (req, res) => {
  const course = await getCourse(req.params.id);
  await assertAccess(course, req.user);
  if (!course.active && req.user.role === 'student') throw fail(403, 'This course has been deactivated');
  res.json(course);
}));

// POST /api/courses
router.post('/', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const { title, description, category, level, thumbnail } = req.body;
  const course = await Course.create({ title, description, category, level, thumbnail, instructor: req.user._id });
  res.status(201).json(course);
}));

// PUT /api/courses/:id
router.put('/:id', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const course = await getCourse(req.params.id);
  assertStaff(course, req.user);
  ['title', 'description', 'category', 'level', 'thumbnail'].forEach((f) => { if (req.body[f] !== undefined) course[f] = req.body[f]; });
  if (req.body.status) {
    if (!['draft', 'published'].includes(req.body.status)) throw fail(400, 'Invalid status');
    const lessons = course.sections.reduce((n, s) => n + s.lessons.length, 0);
    if (req.body.status === 'published' && lessons === 0) throw fail(400, 'Add at least one lesson before publishing');
    course.status = req.body.status;
  }
  await course.save();
  res.json(course);
}));

// DELETE /api/courses/:id
router.delete('/:id', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const course = await getCourse(req.params.id);
  assertStaff(course, req.user);
  await cascade(course._id);
  res.json({ message: 'Course deleted' });
}));

// --- Sections & lessons ---
router.post('/:id/sections', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const course = await getCourse(req.params.id);
  assertStaff(course, req.user);
  if (!req.body.title || !req.body.title.trim()) throw fail(400, 'Section title is required');
  course.sections.push({ title: req.body.title });
  await course.save();
  res.status(201).json(course);
}));

router.delete('/:id/sections/:sid', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const course = await getCourse(req.params.id);
  assertStaff(course, req.user);
  const sec = course.sections.id(req.params.sid);
  if (!sec) throw fail(404, 'Section not found');
  sec.deleteOne();
  await course.save();
  res.json(course);
}));

router.post('/:id/sections/:sid/lessons', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const course = await getCourse(req.params.id);
  assertStaff(course, req.user);
  const sec = course.sections.id(req.params.sid);
  if (!sec) throw fail(404, 'Section not found');
  const { title, type, resourceUrl, content } = req.body;
  if (!title || !title.trim()) throw fail(400, 'Lesson title is required');
  if (['video', 'pdf'].includes(type || 'video') && !resourceUrl) throw fail(400, 'A link is required for video/PDF lessons');
  if (type === 'text' && !content) throw fail(400, 'Content is required for text lessons');
  sec.lessons.push({ title, type, resourceUrl, content });
  await course.save();
  if (course.status === 'published') {
    const enrolled = await Enrollment.find({ course: course._id }).select('student');
    await notify(enrolled.map((e) => e.student), `New lesson "${title}" added to ${course.title}`);
  }
  res.status(201).json(course);
}));

router.delete('/:id/sections/:sid/lessons/:lid', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const course = await getCourse(req.params.id);
  assertStaff(course, req.user);
  const sec = course.sections.id(req.params.sid);
  const lesson = sec && sec.lessons.id(req.params.lid);
  if (!lesson) throw fail(404, 'Lesson not found');
  lesson.deleteOne();
  await course.save();
  res.json(course);
}));

module.exports = router;
