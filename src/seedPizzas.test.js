const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSeedPizzas } = require('./seedPizzas');

test('seed prices increase by size and are identical for both dough types', () => {
  const pizzas = buildSeedPizzas();
  const pepperoni = pizzas.find((pizza) => pizza.name === 'Pepperoni');
  assert.deepEqual(pepperoni.variants.map(({ size, type, price }) => [size, type, price]), [
    [26, 'thin', 395], [26, 'traditional', 395],
    [30, 'thin', 474], [30, 'traditional', 474],
    [40, 'thin', 573], [40, 'traditional', 573]
  ]);
  const twoSizes = pizzas.find((pizza) => pizza.name === 'Ətli Barbekü');
  assert.deepEqual(twoSizes.variants.map(({ size, price }) => [size, price]), [
    [30, 520], [40, 624]
  ]);
});
