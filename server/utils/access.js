const mongoose = require('mongoose');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { fail } = require('./http');

exports.getCourse = async (id) => {
  if (!mongoose.isValidObjectId(id)) throw fail(404, 'Course not found');
  const c = await Course.findById(id);
  if (!c) throw fail(404, 'Course not found');
  return c;
};
// Staff = admin or the instructor who owns the course
exports.isStaff = (course, user) => user.role === 'admin' || course.instructor.equals(user._id);
exports.assertStaff = (course, user) => {
  if (!exports.isStaff(course, user)) throw fail(403, 'You do not own this course');
};
exports.assertAccess = async (course, user) => {
  if (exports.isStaff(course, user)) return;
  const e = await Enrollment.findOne({ student: user._id, course: course._id });
  if (!e) throw fail(403, 'Enrol in this course to access it');
};
exports.progressOf = (course, completed) => {
  const ids = new Set(course.sections.flatMap((s) => s.lessons.map((l) => String(l._id))));
  const total = ids.size;
  const done = completed.filter((id) => ids.has(String(id))).length;
  return total ? Math.round((done / total) * 100) : 0;
};
