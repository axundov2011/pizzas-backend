require('dotenv').config();
const mongoose = require('mongoose');
const Pizza = require('./models/Pizza');
const { buildSeedPizzas } = require('./seedPizzas');

function planPriceUpdates(existingPizzas, seedPizzas) {
  return seedPizzas.map((seed) => {
    const matches = existingPizzas.filter((pizza) => pizza.name === seed.name);
    if (matches.length !== 1) {
      throw new Error(`${seed.name}: dəqiq bir pizza tapılmalıdır; tapıldı: ${matches.length}.`);
    }

    const pizza = matches[0];
    const targetPrices = new Map(seed.variants.map((v) => [`${v.size}:${v.type}`, v.price]));
    const basePrice = seed.variants[0].price;
    const seen = new Set();
    let matchesOld = true;
    let matchesNew = true;
    const variants = pizza.variants.map((variant) => {
      const key = `${variant.size}:${variant.type}`;
      if (!targetPrices.has(key) || seen.has(key)) {
        throw new Error(`${seed.name}: gözlənilməyən və ya təkrarlanan variant var: ${key}.`);
      }
      seen.add(key);
      const price = targetPrices.get(key);
      matchesOld = matchesOld && variant.price === basePrice;
      matchesNew = matchesNew && variant.price === price;
      return { ...variant, price };
    });

    if (seen.size !== targetPrices.size || (!matchesOld && !matchesNew)) {
      throw new Error(`${seed.name}: variantlar və ya qiymətlər gözlənilən ilkin vəziyyətə uyğun deyil.`);
    }
    return { pizza, variants, needsUpdate: !matchesNew };
  });
}

async function updatePizzaPrices() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI mühit dəyişəni təyin edilməyib.');
  }

  await mongoose.connect(process.env.MONGODB_URI);
  const seeds = buildSeedPizzas();
  const existing = await Pizza.find({ name: { $in: seeds.map((pizza) => pizza.name) } }).lean();
  const plan = planPriceUpdates(existing, seeds);
  let updated = 0;
  for (const { pizza, variants, needsUpdate } of plan) {
    if (!needsUpdate) continue;
    const result = await Pizza.updateOne(
      { _id: pizza._id, variants: pizza.variants },
      { $set: { variants } },
      { runValidators: true }
    );
    if (result.matchedCount !== 1) {
      throw new Error(`${pizza.name}: məlumatlar yeniləmə zamanı dəyişib. Əvvəlki yeniləmələr saxlanılıb; yoxlayıb əmri yenidən işlədin.`);
    }
    updated += 1;
  }
  console.log(`${updated} pizzanın variant qiymətləri yeniləndi; ${plan.length - updated} pizza artıq aktual idi.`);
}

if (require.main === module) {
  updatePizzaPrices()
    .catch((err) => {
      console.error('Qiymətləri yeniləmək mümkün olmadı:', err.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
    });
}

module.exports = { planPriceUpdates };
