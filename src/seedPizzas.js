require('dotenv').config();
const mongoose = require('mongoose');
const Pizza = require('./models/Pizza');

const sourcePizzas = [
  {
    title: 'Pepperoni',
    imageUrl: 'https://t4.ftcdn.net/jpg/06/30/89/79/360_F_630897973_MIhRK4H3d5pdCkz1HM8bogKFxY9VFiQL.jpg',
    price: 395, category: 1, rating: 9, sizes: [26, 30, 40], types: [0, 1]
  },
  {
    title: 'Dördpendirli',
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQBCOUpo7HwDXxALhr718xzV2MRfFSqxvulVMxoGi8mTg&s=10',
    price: 450, category: 2, rating: 8, sizes: [26, 40], types: [0]
  },
  {
    title: 'Marqarita',
    imageUrl: 'https://media.istockphoto.com/id/1168754685/tr/foto%C4%9Fraf/beyaz-arka-plan-%C3%BCzerinde-izole-peynir-%C3%BCst-g%C3%B6r%C3%BCn%C3%BCm%C3%BC-ile-pizza-margarita.jpg?s=612x612&w=0&k=20&c=lsIiAiB4agUp1l2X7g1HZJQ4IiKQbJOpxAYGhvek8ZM=',
    price: 320, category: 2, rating: 7, sizes: [26, 30, 40], types: [0, 1]
  },
  {
    title: 'Ətli Barbekü',
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSDyUkDlr3xYIvAWkZ4-16dKKXhUaajqZtbwqD0UcaWBGiC0_THyAbBp7g&s=10',
    price: 520, category: 3, rating: 10, sizes: [30, 40], types: [1]
  },
  {
    title: 'Diabolo (acılı)',
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRU_OilWBBjiG8c9qLuhRhWkUDPjUPv5isn1jTOHKsf0RQAy731aqnWiUFu&s=10',
    price: 480, category: 4, rating: 6, sizes: [26, 30], types: [0, 1]
  },
  {
    title: 'Göbələkli',
    imageUrl: 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRpXGP3rfCn0JEiGDRjZFZ8cFVv1SIzoUHXS9vngCW3ww&s=10',
    price: 360, category: 2, rating: 5, sizes: [26, 30, 40], types: [0, 1]
  },
  {
    title: 'Toyuqlu Qril',
    imageUrl: 'https://pizza.az/upload/resize_cache/iblock/14f/359_355_040cd750bba9870f18aada2478b24840a/14f739c50fd328c5358140ed02579ffb.png',
    price: 430, category: 3, rating: 8, sizes: [30, 40], types: [0, 1]
  },
  {
    title: 'Sosisli Ət Mix',
    imageUrl: 'https://pizza.az/upload/resize_cache/iblock/95e/359_355_040cd750bba9870f18aada2478b24840a/95ef3777825d84f3fe9ba4a65d2a1bcb.jpg',
    price: 495, category: 1, rating: 9, sizes: [26, 30, 40], types: [1]
  }
];

function buildSeedPizzas() {
  return sourcePizzas.map(({ title, imageUrl, price, category, rating, sizes, types }) => ({
    name: title,
    imageUrl,
    category,
    rating,
    variants: sizes.flatMap((size, index) => types.map((type) => ({
      size,
      type: type === 0 ? 'thin' : 'traditional',
      price: Math.round(price * [1, 1.2, 1.45][index])
    })))
  }));
}

async function seedPizzas() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI mühit dəyişəni təyin edilməyib.');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  if (await Pizza.exists({})) {
    throw new Error('Pizzas kolleksiyası boş deyil; mövcud məlumatlar dəyişdirilmədi.');
  }

  const pizzas = buildSeedPizzas();
  await Pizza.insertMany(pizzas);
  console.log(`${pizzas.length} pizza MongoDB-yə əlavə edildi.`);
}

if (require.main === module) {
  seedPizzas()
    .catch((err) => {
      console.error('Pizzaları əlavə etmək mümkün olmadı:', err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      if (mongoose.connection.readyState !== 0) {
        await mongoose.disconnect();
      }
    });
}

module.exports = { buildSeedPizzas };
