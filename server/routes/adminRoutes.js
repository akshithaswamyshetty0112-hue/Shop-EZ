const express = require('express');
const router = express.Router();
const {
  getUsers,
  toggleUserStatus,
  getAllTransactions,
  updateTransactionStatus
} = require('../controllers/adminController');
const { protect } = require('../middleware/auth');
const { admin } = require('../middleware/admin');

// All routes require protection and admin checks
router.use(protect);
router.use(admin);

router.get('/users', getUsers);
router.patch('/users/:id', toggleUserStatus);
router.get('/transactions', getAllTransactions);
router.patch('/transactions/:id', updateTransactionStatus);

module.exports = router;
