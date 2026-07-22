const mongoose = require('mongoose');

const HistoricalPriceSchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true
  },
  price: {
    type: Number,
    required: true
  }
}, { _id: false });

const StockSchema = new mongoose.Schema({
  symbol: {
    type: String,
    required: [true, 'Please add a ticker symbol'],
    unique: true,
    index: true,
    uppercase: true,
    trim: true
  },
  companyName: {
    type: String,
    required: [true, 'Please add a company name'],
    trim: true
  },
  currentPrice: {
    type: Number,
    required: [true, 'Please add a current price']
  },
  dayChange: {
    type: Number,
    default: 0
  },
  dayChangePercent: {
    type: Number,
    default: 0
  },
  sector: {
    type: String,
    default: 'General'
  },
  historicalPrices: [HistoricalPriceSchema],
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Update the updatedAt timestamp before saving
StockSchema.pre('save', function (next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Stock', StockSchema);
