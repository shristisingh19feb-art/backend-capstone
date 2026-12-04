const mongoose = require('mongoose');
module.exports = mongoose.model('Assignment', new mongoose.Schema({
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  title: { type: String, required: [true, 'Assignment title is required'], trim: true },
  instructions: { type: String, default: '' },
  dueDate: { type: Date, required: [true, 'Due date is required'] },
  marks: { type: Number, required: true, min: 1 },
}, { timestamps: true }));
