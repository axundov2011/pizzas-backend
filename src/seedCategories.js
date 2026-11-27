require('dotenv').config();
const mongoose = require('mongoose');
const Category = require('./models/Category');

const categories = [
  { code: 1, name: 'Ətli' },
  { code: 2, name: 'Vegetarian' },
  { code: 3, name: 'Qril' },
  { code: 4, name: 'Acılı' }
];

async function seedCategories() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI mühit dəyişəni təyin edilməyib.');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  await Category.bulkWrite(categories.map((category) => ({
    updateOne: {
      filter: { code: category.code },
      update: { $set: category },
      upsert: true
    }
  })));
  console.log('Kateqoriyalar MongoDB-yə əlavə edildi.');
}

seedCategories()
  .catch((err) => {
    console.error('Kateqoriyaları əlavə etmək mümkün olmadı:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });
