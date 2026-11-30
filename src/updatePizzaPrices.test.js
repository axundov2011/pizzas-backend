const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSeedPizzas } = require('./seedPizzas');
const { planPriceUpdates } = require('./updatePizzaPrices');

test('existing initial prices are updated without changing other variant fields', () => {
  const seed = buildSeedPizzas()[0];
  const old = {
    name: seed.name,
    variants: seed.variants.map((v) => ({ ...v, price: seed.variants[0].price, marker: 'keep' }))
  };
  const [plan] = planPriceUpdates([old], [seed]);
  assert.equal(plan.needsUpdate, true);
  assert.deepEqual(plan.variants.map((v) => v.price), [395, 395, 474, 474, 573, 573]);
  assert(plan.variants.every((v) => v.marker === 'keep'));
  assert.equal(planPriceUpdates([{ ...old, variants: plan.variants }], [seed])[0].needsUpdate, false);
});

test('unexpected prices, missing variants and duplicate names stop the update', () => {
  const seed = buildSeedPizzas()[0];
  const old = { name: seed.name, variants: seed.variants.map((v) => ({ ...v, price: 395 })) };
  const altered = { ...old, variants: old.variants.map((v, i) => i === 1 ? { ...v, price: 400 } : v) };
  assert.throws(() => planPriceUpdates([altered], [seed]));
  assert.throws(() => planPriceUpdates([{ ...old, variants: old.variants.slice(1) }], [seed]));
  assert.throws(() => planPriceUpdates([old, old], [seed]));
});
