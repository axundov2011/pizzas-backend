const Category = require('../models/Category');

async function getCategories(req, res) {
  const categories = await Category.find().sort({ code: 1 }).select('code name -_id').lean();
  return res.json(categories);
}

module.exports = { getCategories };
