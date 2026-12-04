const mongoose = require('mongoose');
const schema = new mongoose.Schema({
  name: { type: String, required: [true, 'Name is required'], trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true },
  role: { type: String, enum: ['admin', 'instructor', 'student'], default: 'student' },
  bio: { type: String, default: '' },
  photo: { type: String, default: '' },
  active: { type: Boolean, default: true },
}, { timestamps: true });
module.exports = mongoose.model('User', schema);
