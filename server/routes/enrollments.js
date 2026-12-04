const router = require('express').Router();
const Enrollment = require('../models/Enrollment');
const { protect, authorize } = require('../middleware/auth');
const { asyncH, fail } = require('../utils/http');
const { getCourse, assertStaff, progressOf } = require('../utils/access');
const notify = require('../utils/notify');

// POST /api/enrollments   { courseId }
router.post('/', protect, authorize('student'), asyncH(async (req, res) => {
  const course = await getCourse(req.body.courseId);
  if (course.status !== 'published' || !course.active) throw fail(400, 'Course is not available for enrolment');
  if (await Enrollment.findOne({ student: req.user._id, course: course._id })) throw fail(409, 'You are already enrolled in this course');
  const e = await Enrollment.create({ student: req.user._id, course: course._id });
  await notify([course.instructor], `${req.user.name} enrolled in ${course.title}`);
  res.status(201).json(e);
}));

// GET /api/enrollments/mine
router.get('/mine', protect, authorize('student'), asyncH(async (req, res) => {
  const list = await Enrollment.find({ student: req.user._id }).populate({ path: 'course', populate: { path: 'instructor', select: 'name' } }).sort('-createdAt');
  res.json(list.filter((e) => e.course).map((e) => {
    const progress = progressOf(e.course, e.completedLessons);
    return {
      _id: e._id,
      course: { _id: e.course._id, title: e.course.title, category: e.course.category, thumbnail: e.course.thumbnail, instructor: e.course.instructor, active: e.course.active },
      progress,
      status: progress === 100 ? 'Completed' : 'In progress',
    };
  }));
}));

// GET /api/enrollments/status/:courseId
router.get('/status/:courseId', protect, asyncH(async (req, res) => {
  const course = await getCourse(req.params.courseId);
  const e = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (!e) return res.json({ enrolled: false, completedLessons: [], progress: 0 });
  res.json({ enrolled: true, completedLessons: e.completedLessons, progress: progressOf(course, e.completedLessons) });
}));

// GET /api/enrollments/course/:courseId   (instructor sees enrolled students)
router.get('/course/:courseId', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const course = await getCourse(req.params.courseId);
  assertStaff(course, req.user);
  const list = await Enrollment.find({ course: course._id }).populate('student', 'name email');
  res.json(list.map((e) => ({ _id: e._id, student: e.student, progress: progressOf(course, e.completedLessons), enrolledAt: e.createdAt })));
}));

// POST /api/enrollments/:courseId/lessons/:lessonId/toggle   (mark complete / incomplete)
router.post('/:courseId/lessons/:lessonId/toggle', protect, authorize('student'), asyncH(async (req, res) => {
  const course = await getCourse(req.params.courseId);
  const e = await Enrollment.findOne({ student: req.user._id, course: course._id });
  if (!e) throw fail(403, 'You are not enrolled in this course');
  const exists = course.sections.some((s) => s.lessons.id(req.params.lessonId));
  if (!exists) throw fail(404, 'Lesson not found');
  const id = String(req.params.lessonId);
  const has = e.completedLessons.some((x) => String(x) === id);
  e.completedLessons = has ? e.completedLessons.filter((x) => String(x) !== id) : [...e.completedLessons, req.params.lessonId];
  await e.save();
  const progress = progressOf(course, e.completedLessons);
  if (!has && progress === 100) await notify([req.user._id], `Congratulations! You completed ${course.title}`);
  res.json({ completedLessons: e.completedLessons, progress });
}));

module.exports = router;
