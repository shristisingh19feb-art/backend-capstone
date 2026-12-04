const router = require('express').Router();
const mongoose = require('mongoose');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');
const Enrollment = require('../models/Enrollment');
const { protect, authorize } = require('../middleware/auth');
const { asyncH, fail } = require('../utils/http');
const { getCourse, isStaff, assertStaff, assertAccess } = require('../utils/access');
const notify = require('../utils/notify');

const getQuiz = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw fail(404, 'Quiz not found');
  const q = await Quiz.findById(id);
  if (!q) throw fail(404, 'Quiz not found');
  return q;
};

// POST /api/quizzes   { courseId, title, questions:[{text, options[], correctIndex}] }
router.post('/', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const course = await getCourse(req.body.courseId);
  assertStaff(course, req.user);
  const { title, questions } = req.body;
  if (!title || !title.trim()) throw fail(400, 'Quiz title is required');
  if (!Array.isArray(questions) || questions.length === 0) throw fail(400, 'Add at least one question');
  questions.forEach((q, i) => {
    const opts = (q.options || []).map((o) => String(o).trim()).filter(Boolean);
    if (!q.text || !q.text.trim()) throw fail(400, `Question ${i + 1}: text is required`);
    if (opts.length < 2) throw fail(400, `Question ${i + 1}: at least 2 options are required`);
    if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= (q.options || []).length || !String(q.options[q.correctIndex]).trim())
      throw fail(400, `Question ${i + 1}: choose a valid correct option`);
  });
  const quiz = await Quiz.create({ course: course._id, title, questions });
  const enrolled = await Enrollment.find({ course: course._id }).select('student');
  await notify(enrolled.map((e) => e.student), `New quiz "${title}" in ${course.title}`);
  res.status(201).json(quiz);
}));

// GET /api/quizzes/course/:courseId   (students get questions without answers + their attempts)
router.get('/course/:courseId', protect, asyncH(async (req, res) => {
  const course = await getCourse(req.params.courseId);
  await assertAccess(course, req.user);
  const quizzes = await Quiz.find({ course: course._id }).lean();
  if (isStaff(course, req.user)) return res.json(quizzes);
  const attempts = await QuizAttempt.find({ student: req.user._id, quiz: { $in: quizzes.map((q) => q._id) } }).sort('-createdAt').lean();
  res.json(quizzes.map((q) => ({
    ...q,
    questions: q.questions.map(({ correctIndex, ...rest }) => rest),
    attempts: attempts.filter((a) => String(a.quiz) === String(q._id)),
  })));
}));

// DELETE /api/quizzes/:id
router.delete('/:id', protect, authorize('instructor', 'admin'), asyncH(async (req, res) => {
  const quiz = await getQuiz(req.params.id);
  assertStaff(await getCourse(quiz.course), req.user);
  await QuizAttempt.deleteMany({ quiz: quiz._id });
  await quiz.deleteOne();
  res.json({ message: 'Quiz deleted' });
}));

// POST /api/quizzes/:id/attempt   { answers:[index,...] }
router.post('/:id/attempt', protect, authorize('student'), asyncH(async (req, res) => {
  const quiz = await getQuiz(req.params.id);
  await assertAccess(await getCourse(quiz.course), req.user);
  const { answers } = req.body;
  if (!Array.isArray(answers) || answers.length !== quiz.questions.length) throw fail(400, 'Answer every question before submitting');
  if (answers.some((a) => !Number.isInteger(a))) throw fail(400, 'Answer every question before submitting');
  const score = quiz.questions.reduce((n, q, i) => n + (q.correctIndex === answers[i] ? 1 : 0), 0);
  const attempt = await QuizAttempt.create({ quiz: quiz._id, student: req.user._id, answers, score, total: quiz.questions.length });
  res.status(201).json({ attempt, correctAnswers: quiz.questions.map((q) => q.correctIndex) });
}));

module.exports = router;
