const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema({
  size: { type: Number, required: true, min: 1 },
  type: { type: String, required: true, enum: ['thin', 'traditional'] },
  price: { type: Number, required: true, min: 0 }
}, { _id: false });

const pizzaSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  description: { type: String, default: '' },
  imageUrl: { type: String, default: '' },
  category: { type: Number, required: true, index: true },
  variants: {
    type: [variantSchema],
    required: true,
    validate: {
      validator(variants) {
        if (variants.length === 0) return false;
        const keys = variants.map(({ size, type }) => `${size}:${type}`);
        return new Set(keys).size === keys.length;
      },
      message: 'Ölçü və xəmir növü kombinasiyası təkrarlana bilməz.'
    }
  },
  rating: { type: Number, default: 0, min: 0 },
  popularity: { type: Number, default: 0, min: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Pizza', pizzaSchema);
