const express = require('express');
const router = express.Router();
const { buyStock, sellStock } = require('../controllers/tradeController');
const { protect } = require('../middleware/auth');
const { validateTrade } = require('../middleware/validator');

router.post('/buy', protect, validateTrade, buyStock);
router.post('/sell', protect, validateTrade, sellStock);

module.exports = router;
