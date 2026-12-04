const mongoose = require('mongoose');
module.exports = mongoose.model('Quiz', new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  title: { type: String, required: [true, 'Quiz title is required'], trim: true },
  questions: [{
    text: { type: String, required: true },
    options: [{ type: String, required: true }],
    correctIndex: { type: Number, required: true },
  }],
}, { timestamps: true }));
