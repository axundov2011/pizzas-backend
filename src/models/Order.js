const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  pizzaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Pizza', required: true },
  name: { type: String, required: true },
  imageUrl: { type: String, default: '' },
  size: { type: Number, required: true },
  type: { type: String, required: true, enum: ['thin', 'traditional'] },
  count: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true, min: 0 },
  lineTotal: { type: Number, required: true, min: 0 }
}, { _id: false });

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  items: {
    type: [orderItemSchema],
    required: true,
    validate: {
      validator: (items) => items.length > 0,
      message: 'Sifariş ən azı bir pizza ehtiva etməlidir.'
    }
  },
  total: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['pending_payment', 'paid', 'failed'],
    default: 'pending_payment'
  },
  paidAt: { type: Date, default: null },
  paymentCard: {
    brand: String,
    last4: String
  },
  paymentTokenHash: { type: String, select: false, required: true }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
