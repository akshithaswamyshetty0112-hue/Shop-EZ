const mongoose = require('mongoose');

const HoldingSchema = new mongoose.Schema({
  stock: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Stock',
    required: true
  },
  quantity: {
    type: Number,
    required: true,
    min: [0, 'Quantity cannot be negative']
  },
  avgBuyPrice: {
    type: Number,
    required: true,
    min: [0, 'Average buy price cannot be negative']
  }
}, { _id: false });

const PortfolioSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    unique: true,
    index: true
  },
  holdings: [HoldingSchema],
  cashBalance: {
    type: Number,
    default: 100000 // In sync with User.balance
  }
});

module.exports = mongoose.model('Portfolio', PortfolioSchema);
