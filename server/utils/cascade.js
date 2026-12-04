const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const Assignment = require('../models/Assignment');
const Submission = require('../models/Submission');
const Quiz = require('../models/Quiz');
const QuizAttempt = require('../models/QuizAttempt');

// Delete a course and everything that belongs to it
module.exports = async (courseId) => {
  const as = await Assignment.find({ course: courseId }).select('_id');
  const qs = await Quiz.find({ course: courseId }).select('_id');
  await Submission.deleteMany({ assignment: { $in: as.map((a) => a._id) } });
  await QuizAttempt.deleteMany({ quiz: { $in: qs.map((q) => q._id) } });
  await Assignment.deleteMany({ course: courseId });
  await Quiz.deleteMany({ course: courseId });
  await Enrollment.deleteMany({ course: courseId });
  await Course.findByIdAndDelete(courseId);
};
