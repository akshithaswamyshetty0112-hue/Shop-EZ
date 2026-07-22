const User = require('../models/User');
const Transaction = require('../models/Transaction');
const Portfolio = require('../models/Portfolio');
const Stock = require('../models/Stock');
const mongoose = require('mongoose');

// Helper to calculate new average buy price
const calculateNewAvgPrice = (oldQty, oldAvg, newQty, newPrice) => {
  const totalCost = (oldQty * oldAvg) + (newQty * newPrice);
  const totalQty = oldQty + newQty;
  return parseFloat((totalCost / totalQty).toFixed(4));
};

// @desc    Get all users (Admin only)
// @route   GET /api/admin/users
// @access  Private/Admin
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    res.json({
      success: true,
      count: users.length,
      data: users
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Toggle user active status (Admin only)
// @route   PATCH /api/admin/users/:id
// @access  Private/Admin
const toggleUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Admins cannot deactivate themselves
    if (user._id.toString() === req.user.id.toString()) {
      return res.status(400).json({ success: false, message: 'You cannot deactivate your own admin account' });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.json({
      success: true,
      message: `User account has been ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all transactions (Admin only)
// @route   GET /api/admin/transactions
// @access  Private/Admin
const getAllTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({})
      .populate('user', 'name email role')
      .populate('stock')
      .sort({ timestamp: -1 });

    res.json({
      success: true,
      count: transactions.length,
      data: transactions
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or Reject a pending transaction (Admin only)
// @route   PATCH /api/admin/transactions/:id
// @access  Private/Admin
const updateTransactionStatus = async (req, res, next) => {
  const { status } = req.body; // APPROVED or REJECTED
  const transactionId = req.params.id;

  if (!['APPROVED', 'REJECTED'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status. Must be APPROVED or REJECTED' });
  }

  const session = await mongoose.startSession();
  let useTransaction = true;

  try {
    try {
      session.startTransaction();
    } catch (txnError) {
      useTransaction = false; // Fallback
    }

    const opts = useTransaction ? { session } : {};

    // 1. Fetch transaction
    const transaction = await Transaction.findById(transactionId).session(session);
    if (!transaction) {
      return res.status(404).json({ success: false, message: 'Transaction not found' });
    }

    if (transaction.status !== 'PENDING') {
      return res.status(400).json({ success: false, message: `Transaction has already been finalized as ${transaction.status}` });
    }

    // 2. Fetch User & Portfolio
    const user = await User.findById(transaction.user).session(session);
    const portfolio = await Portfolio.findOne({ user: transaction.user }).session(session);

    if (!user || !portfolio) {
      return res.status(404).json({ success: false, message: 'User or portfolio associated with transaction not found' });
    }

    // 3. Process Transaction Status Change
    if (status === 'APPROVED') {
      if (transaction.type === 'BUY') {
        // Cash was already deducted during submission (escrowed)
        // Add holdings to the portfolio
        const holdingIndex = portfolio.holdings.findIndex(
          (h) => h.stock.toString() === transaction.stock.toString()
        );

        if (holdingIndex >= 0) {
          const currentHolding = portfolio.holdings[holdingIndex];
          const newAvg = calculateNewAvgPrice(
            currentHolding.quantity,
            currentHolding.avgBuyPrice,
            transaction.quantity,
            transaction.pricePerUnit
          );
          currentHolding.quantity += transaction.quantity;
          currentHolding.avgBuyPrice = newAvg;
        } else {
          portfolio.holdings.push({
            stock: transaction.stock,
            quantity: transaction.quantity,
            avgBuyPrice: transaction.pricePerUnit
          });
        }
      } else if (transaction.type === 'SELL') {
        // Stock holding was already deducted during submission (escrowed)
        // Credit the cash proceeds to the user balance and portfolio cashBalance
        portfolio.cashBalance = parseFloat((portfolio.cashBalance + transaction.totalAmount).toFixed(2));
        user.balance = portfolio.cashBalance;
        
        await user.save(opts);
      }
      
      await portfolio.save(opts);
    } else if (status === 'REJECTED') {
      if (transaction.type === 'BUY') {
        // Cash was deducted during submission, refund it now
        portfolio.cashBalance = parseFloat((portfolio.cashBalance + transaction.totalAmount).toFixed(2));
        user.balance = portfolio.cashBalance;

        await user.save(opts);
        await portfolio.save(opts);
      } else if (transaction.type === 'SELL') {
        // Stock holding was deducted during submission, restore it now
        const holdingIndex = portfolio.holdings.findIndex(
          (h) => h.stock.toString() === transaction.stock.toString()
        );

        if (holdingIndex >= 0) {
          // If holding exists, restore quantity (average price remains or merges)
          portfolio.holdings[holdingIndex].quantity = parseFloat(
            (portfolio.holdings[holdingIndex].quantity + transaction.quantity).toFixed(4)
          );
        } else {
          // Re-create holding
          portfolio.holdings.push({
            stock: transaction.stock,
            quantity: transaction.quantity,
            avgBuyPrice: transaction.pricePerUnit
          });
        }
        await portfolio.save(opts);
      }
    }

    // 4. Update Transaction Status
    transaction.status = status;
    await transaction.save(opts);

    if (useTransaction) {
      await session.commitTransaction();
    }

    res.json({
      success: true,
      message: `Transaction ${transactionId} has been ${status.toLowerCase()}`,
      data: transaction
    });
  } catch (error) {
    if (useTransaction) {
      await session.abortTransaction();
    }
    next(error);
  } finally {
    session.endSession();
  }
};

module.exports = {
  getUsers,
  toggleUserStatus,
  getAllTransactions,
  updateTransactionStatus
};
