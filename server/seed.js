// Run with: npm run seed   (WARNING: clears existing data)
require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Course = require('./models/Course');
const Enrollment = require('./models/Enrollment');
const Assignment = require('./models/Assignment');
const Submission = require('./models/Submission');
const Quiz = require('./models/Quiz');
const QuizAttempt = require('./models/QuizAttempt');
const Notification = require('./models/Notification');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([User, Course, Enrollment, Assignment, Submission, Quiz, QuizAttempt, Notification].map((m) => m.deleteMany({})));
  const h = (p) => bcrypt.hash(p, 10);
  const admin = await User.create({ name: 'Admin User', email: 'admin@lms.com', role: 'admin', passwordHash: await h('admin123') });
  const teacher = await User.create({ name: 'Priya Sharma', email: 'instructor@lms.com', role: 'instructor', bio: 'Full-stack developer and teacher.', passwordHash: await h('instructor123') });
  const student = await User.create({ name: 'Rahul Verma', email: 'student@lms.com', role: 'student', passwordHash: await h('student123') });

  const web = await Course.create({
    title: 'Web Development Basics', category: 'Programming', level: 'Beginner', status: 'published', instructor: teacher._id,
    description: 'Learn HTML, CSS and JavaScript from scratch and build your first web pages.',
    thumbnail: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=600',
    sections: [
      { title: 'Getting Started', lessons: [
        { title: 'What is the Web?', type: 'text', content: 'The web is a system of linked pages served by web servers and displayed in browsers.' },
        { title: 'HTML in 10 minutes', type: 'video', resourceUrl: 'https://www.youtube.com/watch?v=qz0aGYrrlhU' } ] },
      { title: 'Styling', lessons: [
        { title: 'CSS Crash Course', type: 'video', resourceUrl: 'https://www.youtube.com/watch?v=yfoY53QXEnI' },
        { title: 'Cheat sheet', type: 'pdf', resourceUrl: 'https://www.w3.org/WAI/WCAG21/quickref/' } ] },
    ],
  });
  await Course.create({
    title: 'Data Structures Primer', category: 'Computer Science', level: 'Intermediate', status: 'published', instructor: teacher._id,
    description: 'Arrays, stacks, queues, linked lists and trees explained simply.',
    sections: [{ title: 'Basics', lessons: [{ title: 'Arrays and Lists', type: 'text', content: 'An array stores items in contiguous memory.' }] }],
  });
  await Course.create({ title: 'Draft Course (unpublished)', category: 'Misc', description: 'Only visible to the instructor.', instructor: teacher._id });

  const as = await Assignment.create({ course: web._id, title: 'Build a profile page', instructions: 'Create a one-page HTML profile and submit the GitHub link.', dueDate: new Date(Date.now() + 14 * 864e5), marks: 20 });
  await Quiz.create({ course: web._id, title: 'HTML Basics Quiz', questions: [
    { text: 'What does HTML stand for?', options: ['Hyper Text Markup Language', 'High Tech Modern Language', 'Home Tool Markup Language'], correctIndex: 0 },
    { text: 'Which tag creates a hyperlink?', options: ['<link>', '<a>', '<href>', '<p>'], correctIndex: 1 },
  ] });
  await Enrollment.create({ student: student._id, course: web._id, completedLessons: [web.sections[0].lessons[0]._id] });
  await Submission.create({ assignment: as._id, student: student._id, content: 'https://github.com/example/profile-page' });
  console.log('Seed complete.\n admin@lms.com / admin123\n instructor@lms.com / instructor123\n student@lms.com / student123');
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
