const express = require('express');
const { createOrder, fakePay, getOrder, getMyOrders } = require('../controllers/orderController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.post('/', createOrder);
router.get('/', getMyOrders);
router.get('/:id', getOrder);
router.post('/:id/fake-pay', fakePay);

module.exports = router;
