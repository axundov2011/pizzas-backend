const mongoose = require('mongoose');
const { createHash, randomBytes } = require('crypto');
const Pizza = require('../models/Pizza');
const Order = require('../models/Order');

const allowedTypes = new Set(['thin', 'traditional']);
const fakePaymentEnabled =
  process.env.NODE_ENV !== 'production' || process.env.ALLOW_FAKE_PAYMENT === 'true';

async function createOrder(req, res) {

  if (!fakePaymentEnabled) {
    return res.status(403).json({ message: 'Saxta ödəniş production mühitində aktiv deyil.' });
  }

  if (!req.user.card) {
    return res.status(403).json({ code: 'CARD_REQUIRED', message: 'Sifariş vermək üçün ödəniş kartı əlavə edin.' });
  }

  const items = req.body && req.body.items;

  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return res.status(400).json({ message: 'items 1-dən 50-yə qədər sifariş sətri olmalıdır.' });
  }

  for (const item of items) {
    if (!item || !mongoose.isValidObjectId(item.pizzaId)) {
      return res.status(400).json({ message: 'Hər sifariş sətrində düzgün pizzaId olmalıdır.' });
    }
    if (!Number.isFinite(item.size) || item.size <= 0) {
      return res.status(400).json({ message: 'size müsbət rəqəm olmalıdır.' });
    }
    if (!allowedTypes.has(item.type)) {
      return res.status(400).json({ message: 'type thin və ya traditional olmalıdır.' });
    }
    if (!Number.isInteger(item.count) || item.count < 1 || item.count > 99) {
      return res.status(400).json({ message: 'count 1-dən 99-a qədər tam ədəd olmalıdır.' });
    }
  }

  const pizzaIds = [...new Set(items.map((item) => String(item.pizzaId)))];
  const pizzas = await Pizza.find({ _id: { $in: pizzaIds } }).lean();
  const pizzasById = new Map(pizzas.map((pizza) => [String(pizza._id), pizza]));

  const orderItems = [];
  for (const item of items) {
    const pizza = pizzasById.get(String(item.pizzaId));
    if (!pizza) {
      return res.status(400).json({ message: `Pizza tapılmadı: ${item.pizzaId}` });
    }

    const variant = pizza.variants.find(
      (candidate) => candidate.size === item.size && candidate.type === item.type
    );
    if (!variant) {
      return res.status(400).json({
        message: `${pizza.name} üçün seçilmiş ölçü və xəmir növü mövcud deyil.`
      });
    }

    orderItems.push({
      pizzaId: pizza._id,
      name: pizza.name,
      imageUrl: pizza.imageUrl,
      size: variant.size,
      type: variant.type,
      count: item.count,
      unitPrice: variant.price,
      lineTotal: variant.price * item.count
    });
  }

  const total = orderItems.reduce((sum, item) => sum + item.lineTotal, 0);
  const paymentToken = randomBytes(32).toString('hex');
  const order = await Order.create({
    user: req.user._id,
    items: orderItems,
    total,
    status: 'pending_payment',
    paymentCard: { brand: req.user.card.brand, last4: req.user.card.last4 },
    paymentTokenHash: createHash('sha256').update(paymentToken).digest('hex')
  });
  const orderResponse = order.toObject();
  delete orderResponse.paymentTokenHash;

  return res.status(201).json({
    order: orderResponse,
    payment: {
      token: paymentToken,
      endpoint: `/api/orders/${order.id}/fake-pay`
    }
  });
}

async function fakePay(req, res) {
  if (!fakePaymentEnabled) {
    return res.status(403).json({ message: 'Saxta ödəniş production mühitində aktiv deyil.' });
  }

  const { result, token } = req.body || {};
  if (!['success', 'fail'].includes(result)) {
    return res.status(400).json({ message: 'result success və ya fail olmalıdır.' });
  }
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(401).json({ message: 'Ödəniş tokeni yanlışdır və ya yoxdur.' });
  }
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Sifariş ID formatı yanlışdır.' });
  }

  const paymentTokenHash = createHash('sha256').update(token).digest('hex');
  const status = result === 'success' ? 'paid' : 'failed';
  const order = await Order.findOneAndUpdate(
    {
      _id: req.params.id,
      user: req.user._id,
      status: 'pending_payment',
      paymentTokenHash
    },
    {
      $set: {
        status,
        paidAt: status === 'paid' ? new Date() : null
      }
    },
    { returnDocument: 'after', runValidators: true }
  ).select('-paymentTokenHash').lean();

  if (order) {
    return res.json({ order });
  }

  const existingOrder = await Order.findOne({ _id: req.params.id, user: req.user._id }).select('status').lean();
  if (!existingOrder) {
    return res.status(404).json({ message: 'Sifariş tapılmadı.' });
  }
  if (existingOrder.status !== 'pending_payment') {
    return res.status(409).json({ message: 'Bu sifariş üçün ödəniş artıq tamamlanıb.' });
  }
  return res.status(401).json({ message: 'Ödəniş tokeni yanlışdır və ya yoxdur.' });
}

async function getOrder(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({ message: 'Sifariş ID formatı yanlışdır.' });
  }
  const order = await Order.findOne({ _id: req.params.id, user: req.user._id }).lean();
  if (!order) {
    return res.status(404).json({ message: 'Sifariş tapılmadı.' });
  }
  return res.json({ order });
}

async function getMyOrders(req, res) {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(100).lean();
  return res.json({ orders });
}

module.exports = { createOrder, fakePay, getOrder, getMyOrders };
