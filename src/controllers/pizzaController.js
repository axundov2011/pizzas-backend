const mongoose = require('mongoose');
const Pizza = require('../models/Pizza');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

async function getPizzas(req, res) {
  const page = Number(req.query.page === undefined ? 1 : req.query.page);
  const limit = Number(req.query.limit === undefined ? 12 : req.query.limit);
  const sortBy = req.query.sortBy || 'popularity';
  const order = req.query.order || 'desc';

  if (!Number.isInteger(page) || page < 1 ||
      !Number.isInteger(limit) || limit < 1 || limit > 100) {
    return res.status(400).json({ message: 'page və limit müsbət tam ədəd olmalıdır; limit ən çox 100 ola bilər.' });
  }

  if (!['price', 'name', 'popularity', 'rating'].includes(sortBy)) {
    return res.status(400).json({ message: 'sortBy yalnız price, name, popularity və ya rating ola bilər.' });
  }

  if (!['asc', 'desc'].includes(order)) {
    return res.status(400).json({ message: 'order yalnız asc və ya desc ola bilər.' });
  }

  const match = {};
  if (req.query.category !== undefined) {
    const category = Number(req.query.category);
    if (!Number.isInteger(category) || category < 1) {
      return res.status(400).json({ message: 'category müsbət tam ədəd olmalıdır.' });
    }
    match.category = category;
  }

  if (req.query.search) {
    match.name = { $regex: escapeRegex(String(req.query.search)), $options: 'i' };
  }

  const direction = order === 'asc' ? 1 : -1;
  const pipeline = [{ $match: match }];

  if (sortBy === 'price') {
    pipeline.push({ $addFields: { _sortPrice: { $min: '$variants.price' } } });
  }

  pipeline.push(
    { $sort: { [sortBy === 'price' ? '_sortPrice' : sortBy]: direction, _id: 1 } },
    {
      $facet: {
        pizzas: [
          { $skip: (page - 1) * limit },
          { $limit: limit },
          { $project: { _sortPrice: 0 } }
        ],
        metadata: [{ $count: 'totalItems' }]
      }
    }
  );

  const [result] = await Pizza.aggregate(pipeline);
  const totalItems = result.metadata[0] ? result.metadata[0].totalItems : 0;

  return res.json({
    pizzas: result.pizzas,
    page,
    limit,
    totalItems,
    totalPages: Math.ceil(totalItems / limit)
  });
}

async function getPizzaById(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Pizza ID formatı yanlışdır.' });
  }

  const pizza = await Pizza.findById(req.params.id).lean();
  if (!pizza) {
    return res.status(404).json({ message: 'Pizza tapılmadı.' });
  }

  return res.json(pizza);
}

module.exports = { getPizzas, getPizzaById };
