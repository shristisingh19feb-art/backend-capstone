const mongoose = require('mongoose');
const lessonSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  type: { type: String, enum: ['video', 'pdf', 'text'], default: 'video' },
  resourceUrl: { type: String, default: '' },
  content: { type: String, default: '' },
});
const sectionSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  lessons: [lessonSchema], // array order = lesson order
});
const schema = new mongoose.Schema({
  title: { type: String, required: [true, 'Title is required'], trim: true },
  description: { type: String, required: [true, 'Description is required'] },
  category: { type: String, required: [true, 'Category is required'], trim: true },
  level: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
  thumbnail: { type: String, default: '' },
  instructor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  status: { type: String, enum: ['draft', 'published'], default: 'draft' },
  active: { type: Boolean, default: true }, // admin can deactivate
  sections: [sectionSchema],
}, { timestamps: true });
module.exports = mongoose.model('Course', schema);
