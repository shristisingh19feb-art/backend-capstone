const mongoose = require('mongoose');
module.exports = mongoose.model('QuizAttempt', new mongoose.Schema({
  quiz: { type: mongoose.Schema.Types.ObjectId, ref: 'Quiz', required: true },
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  answers: [Number],
  score: Number,
  total: Number,
}, { timestamps: true }));
