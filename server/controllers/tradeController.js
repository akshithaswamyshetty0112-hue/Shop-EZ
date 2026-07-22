const mongoose = require('mongoose');
const User = require('../models/User');
const Stock = require('../models/Stock');
const Transaction = require('../models/Transaction');
const Portfolio = require('../models/Portfolio');
// Helper to calculate new average buy price
const calculateNewAvgPrice = (oldQty, oldAvg, newQty, newPrice) => {
  const totalCost = (oldQty * oldAvg) + (newQty * newPrice);
  const totalQty = oldQty + newQty;
  return parseFloat((totalCost / totalQty).toFixed(4));
};
// @desc    Buy a stock
// @route   POST /api/trade/buy
// @access  Private
const buyStock = async (req, res, next) => {
  const { symbol, quantity } = req.body;
  const userId = req.user.id;
  const session = await mongoose.startSession();
  let useTransaction = true;
  try {
    try {
      session.startTransaction();
    } catch (txnError) {
      useTransaction = false; // Fallback if replica sets are not enabled locally
    }
    const opts = useTransaction ? { session } : {};
    // 1. Fetch Stock
    const stock = await Stock.findOne({ symbol: symbol.toUpperCase() }).session(session);
    if (!stock) {
      return res.status(404).json({ success: false, message: 'Stock not found' });
    }
    const price = stock.currentPrice;
    const totalCost = parseFloat((quantity * price).toFixed(2));
    // 2. Fetch User and Portfolio
    const user = await User.findById(userId).session(session);
    const portfolio = await Portfolio.findOne({ user: userId }).session(session);
    if (!user || !portfolio) {
      return res.status(404).json({ success: false, message: 'User or portfolio not found' });
    }
    // 3. Validate Cash Balance
    if (portfolio.cashBalance < totalCost) {
      return res.status(400).json({
        success: false,
        message: `Insufficient cash balance. Required: $${totalCost}, Available: $${portfolio.cashBalance.toFixed(2)}`
      });
    }
    // 4. Check if trade requires admin review (>= $50,000)
    const isPending = totalCost >= 50000;
    const status = isPending ? 'PENDING' : 'APPROVED';
    // 5. Deduct Cash (Escrow immediately to prevent double spending)
    portfolio.cashBalance = parseFloat((portfolio.cashBalance - totalCost).toFixed(2));
    user.balance = portfolio.cashBalance; // Keep User.balance in sync
    await portfolio.save(opts);
    await user.save(opts);
    // 6. Update Holdings (Only if trade is APPROVED directly)
    if (!isPending) {
      const holdingIndex = portfolio.holdings.findIndex(
        (h) => h.stock.toString() === stock._id.toString()
      );
      if (holdingIndex >= 0) {
        // Update existing holding
        const currentHolding = portfolio.holdings[holdingIndex];
        const newAvg = calculateNewAvgPrice(
          currentHolding.quantity,
          currentHolding.avgBuyPrice,
          quantity,
          price
        );
        currentHolding.quantity += quantity;
        currentHolding.avgBuyPrice = newAvg;
      } else {
        // Add new holding
        portfolio.holdings.push({
          stock: stock._id,
          quantity,
          avgBuyPrice: price
        });
      }
      await portfolio.save(opts);
    }
    // 7. Create Transaction
    const transaction = await Transaction.create(
      [
        {
          user: userId,
          stock: stock._id,
          type: 'BUY',
          quantity,
          pricePerUnit: price,
          totalAmount: totalCost,
          status
        }
      ],
      opts
    );
    if (useTransaction) {
      await session.commitTransaction();
    }
    res.status(201).json({
      success: true,
      message: isPending
        ? 'Trade of $50,000 or more submitted for approval. Cash has been reserved.'
        : 'Buy trade completed successfully.',
      data: transaction[0],
      portfolio: {
        cashBalance: portfolio.cashBalance,
        holdings: portfolio.holdings
      }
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
// @desc    Sell a stock
// @route   POST /api/trade/sell
// @access  Private
const sellStock = async (req, res, next) => {
  const { symbol, quantity } = req.body;
  const userId = req.user.id;
  const session = await mongoose.startSession();
  let useTransaction = true;
  try {
    try {
      session.startTransaction();
    } catch (txnError) {
      useTransaction = false; // Fallback
    }
    const opts = useTransaction ? { session } : {};
    // 1. Fetch Stock
    const stock = await Stock.findOne({ symbol: symbol.toUpperCase() }).session(session);
    if (!stock) {
      return res.status(404).json({ success: false, message: 'Stock not found' });
    }
    const price = stock.currentPrice;
    const totalCredit = parseFloat((quantity * price).toFixed(2));
    // 2. Fetch Portfolio & User
    const portfolio = await Portfolio.findOne({ user: userId }).session(session);
    const user = await User.findById(userId).session(session);
    if (!portfolio || !user) {
      return res.status(404).json({ success: false, message: 'Portfolio or user not found' });
    }
    // 3. Find and Validate Holding
    const holdingIndex = portfolio.holdings.findIndex(
      (h) => h.stock.toString() === stock._id.toString()
    );
    if (holdingIndex === -1 || portfolio.holdings[holdingIndex].quantity < quantity) {
      const availableQty = holdingIndex === -1 ? 0 : portfolio.holdings[holdingIndex].quantity;
      return res.status(400).json({
        success: false,
        message: `Insufficient holdings. Required: ${quantity}, Available: ${availableQty}`
      });
    }
    // 4. Check if trade requires admin review (>= $50,000)
    const isPending = totalCredit >= 50000;
    const status = isPending ? 'PENDING' : 'APPROVED';
    // 5. Escrow holdings immediately if PENDING, or execute directly if APPROVED
    const currentHolding = portfolio.holdings[holdingIndex];
    currentHolding.quantity = parseFloat((currentHolding.quantity - quantity).toFixed(4));
    if (currentHolding.quantity === 0) {
      portfolio.holdings.splice(holdingIndex, 1);
    }
    await portfolio.save(opts);
    // 6. Update Cash (Only if trade is APPROVED directly)
    if (!isPending) {
      portfolio.cashBalance = parseFloat((portfolio.cashBalance + totalCredit).toFixed(2));
      user.balance = portfolio.cashBalance; // Keep User.balance in sync
      await portfolio.save(opts);
      await user.save(opts);
    }
    // 7. Create Transaction
    const transaction = await Transaction.create(
      [
        {
          user: userId,
          stock: stock._id,
          type: 'SELL',
          quantity,
          pricePerUnit: price,
          totalAmount: totalCredit,
          status
        }
      ],
      opts
    );
    if (useTransaction) {
      await session.commitTransaction();
    }
    res.status(201).json({
      success: true,
      message: isPending
        ? 'Trade of $50,000 or more submitted for approval. Holdings have been reserved.'
        : 'Sell trade completed successfully.',
      data: transaction[0],
      portfolio: {
        cashBalance: portfolio.cashBalance,
        holdings: portfolio.holdings
      }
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
// @desc    Get user's transactions
// @route   GET /api/transactions
// @access  Private
const getTransactions = async (req, res, next) => {
  try {
    const transactions = await Transaction.find({ user: req.user.id })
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
module.exports = {
  buyStock,
  sellStock,
  getTransactions
};