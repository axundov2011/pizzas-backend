const mongoose = require('mongoose');

const cardSchema = new mongoose.Schema({
  brand: { type: String, enum: ['visa', 'mastercard'], required: true },
  last4: { type: String, required: true },
  expMonth: { type: Number, required: true },
  expYear: { type: Number, required: true },
  holderName: { type: String, required: true }
}, { _id: false });

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true, trim: true },
  lastName: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true },
  passwordHash: { type: String, required: true, select: false },
  card: { type: cardSchema, default: undefined }
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);
