const express = require('express');
const router = express.Router();
const {
  getStocks,
  getStockBySymbol,
  createStock,
  updateStock,
  deleteStock
} = require('../controllers/stockController');
const { protect } = require('../middleware/auth');
const { admin } = require('../middleware/admin');
const { validateStock } = require('../middleware/validator');

router.get('/', getStocks);
router.get('/:symbol', getStockBySymbol);

// Admin-only stock management
router.post('/', protect, admin, validateStock, createStock);
router.put('/:id', protect, admin, validateStock, updateStock);
router.delete('/:id', protect, admin, deleteStock);

module.exports = router;
