const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  code: { type: Number, required: true, unique: true },
  name: { type: String, required: true, trim: true }
}, { timestamps: true });

module.exports = mongoose.model('Category', categorySchema);
