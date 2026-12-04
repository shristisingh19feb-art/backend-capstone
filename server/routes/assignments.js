const router = require('express').Router();
const mongoose = require('mongoose');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Enrollment = require('../models/Enrollment');
const { protect, authorize } = require('../middleware/auth');
const { asyncH, fail } = require('../utils/http');
const { getCourse, isStaff, assertStaff, assertAccess } = require('../utils/access');
const notify = require('../utils/notify');

const getAssignment = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw fail(404, 'Assignment not found');
  const a = await Assignment.findById(id);
  if (!a) throw fail(404, 'Assignment not found');
  return a;
};

// POST /api/assignments   (instructor creates)
router.post('/', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const course = await getCourse(req.body.courseId);
  assertStaff(course, req.user);
  const { title, instructions, dueDate, marks } = req.body;
  const a = await Assignment.create({ course: course._id, title, instructions, dueDate, marks: Number(marks) });
  const enrolled = await Enrollment.find({ course: course._id }).select('student');
  await notify(enrolled.map((e) => e.student), `New assignment "${title}" in ${course.title}`);
  res.status(201).json(a);
}));

// GET /api/assignments/course/:courseId
router.get('/course/:courseId', protect, asyncH(async (req, res) => {
  const course = await getCourse(req.params.courseId);
  await assertAccess(course, req.user);
  const list = await Assignment.find({ course: course._id }).sort('dueDate').lean();
  if (isStaff(course, req.user)) return res.json(list);
  const subs = await Submission.find({ student: req.user._id, assignment: { $in: list.map((a) => a._id) } }).lean();
  res.json(list.map((a) => ({ ...a, mySubmission: subs.find((s) => String(s.assignment) === String(a._id)) || null })));
}));

// DELETE /api/assignments/:id
router.delete('/:id', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const a = await getAssignment(req.params.id);
  assertStaff(await getCourse(a.course), req.user);
  await Submission.deleteMany({ assignment: a._id });
  await a.deleteOne();
  res.json({ message: 'Assignment deleted' });
}));

// POST /api/assignments/:id/submit   (student; re-submit allowed until graded)
router.post('/:id/submit', protect, authorize('student'), asyncH(async (req, res) => {
  const a = await getAssignment(req.params.id);
  const course = await getCourse(a.course);
  await assertAccess(course, req.user);
  const content = (req.body.content || '').trim();
  if (!content) throw fail(400, 'Submission content (text or link) is required');
  if (new Date() > a.dueDate) throw fail(400, 'The deadline for this assignment has passed');
  let sub = await Submission.findOne({ assignment: a._id, student: req.user._id });
  if (sub && sub.status === 'graded') throw fail(400, 'This submission has already been graded');
  if (sub) { sub.content = content; await sub.save(); }
  else sub = await Submission.create({ assignment: a._id, student: req.user._id, content });
  await notify([course.instructor], `${req.user.name} submitted "${a.title}"`);
  res.status(201).json(sub);
}));

// GET /api/assignments/:id/submissions   (instructor reviews)
router.get('/:id/submissions', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const a = await getAssignment(req.params.id);
  assertStaff(await getCourse(a.course), req.user);
  res.json(await Submission.find({ assignment: a._id }).populate('student', 'name email').sort('-updatedAt'));
}));

// PUT /api/assignments/submissions/:sid/grade
router.put('/submissions/:sid/grade', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.sid)) throw fail(404, 'Submission not found');
  const sub = await Submission.findById(req.params.sid);
  if (!sub) throw fail(404, 'Submission not found');
  const a = await getAssignment(sub.assignment);
  assertStaff(await getCourse(a.course), req.user);
  const score = Number(req.body.score);
  if (Number.isNaN(score) || score < 0 || score > a.marks) throw fail(400, `Score must be between 0 and ${a.marks}`);
  sub.score = score;
  sub.feedback = req.body.feedback || '';
  sub.status = 'graded';
  await sub.save();
  await notify([sub.student], `Your submission for "${a.title}" was graded: ${score}/${a.marks}`);
  res.json(sub);
}));

module.exports = router;
