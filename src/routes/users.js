const express = require('express');
const { saveCard, removeCard } = require('../controllers/cardController');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

router.use(requireAuth);
router.put('/me/card', saveCard);
router.delete('/me/card', removeCard);

module.exports = router;
