const Stock = require('../models/Stock');

// @desc    Get all stocks with search and filter
// @route   GET /api/stocks
// @access  Public
const getStocks = async (req, res, next) => {
  try {
    const { search, sector } = req.query;
    let query = {};

    // Search by symbol or companyName
    if (search) {
      query.$or = [
        { symbol: { $regex: search, $options: 'i' } },
        { companyName: { $regex: search, $options: 'i' } }
      ];
    }

    // Filter by sector
    if (sector) {
      query.sector = sector;
    }

    const stocks = await Stock.find(query).sort({ symbol: 1 });

    res.json({
      success: true,
      count: stocks.length,
      data: stocks
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single stock by symbol
// @route   GET /api/stocks/:symbol
// @access  Public
const getStockBySymbol = async (req, res, next) => {
  try {
    const stock = await Stock.findOne({ symbol: req.params.symbol.toUpperCase() });

    if (!stock) {
      return res.status(404).json({ success: false, message: 'Stock not found' });
    }

    res.json({
      success: true,
      data: stock
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new stock (Admin only)
// @route   POST /api/stocks
// @access  Private/Admin
const createStock = async (req, res, next) => {
  try {
    const { symbol, companyName, currentPrice, sector, historicalPrices } = req.body;

    const stockExists = await Stock.findOne({ symbol: symbol.toUpperCase() });

    if (stockExists) {
      return res.status(400).json({ success: false, message: 'Stock symbol already exists' });
    }

    // Default historicalPrices if none provided
    const history = historicalPrices || [{ date: new Date(), price: currentPrice }];

    const stock = await Stock.create({
      symbol: symbol.toUpperCase(),
      companyName,
      currentPrice,
      sector,
      historicalPrices: history
    });

    res.status(201).json({
      success: true,
      data: stock
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a stock (Admin only)
// @route   PUT /api/stocks/:id
// @access  Private/Admin
const updateStock = async (req, res, next) => {
  try {
    let stock = await Stock.findById(req.params.id);

    if (!stock) {
      return res.status(404).json({ success: false, message: 'Stock not found' });
    }

    // Prevent changing symbol if it duplicates another
    if (req.body.symbol && req.body.symbol.toUpperCase() !== stock.symbol) {
      const duplicate = await Stock.findOne({ symbol: req.body.symbol.toUpperCase() });
      if (duplicate) {
        return res.status(400).json({ success: false, message: 'Stock symbol already exists' });
      }
      req.body.symbol = req.body.symbol.toUpperCase();
    }

    stock = await Stock.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.json({
      success: true,
      data: stock
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a stock (Admin only)
// @route   DELETE /api/stocks/:id
// @access  Private/Admin
const deleteStock = async (req, res, next) => {
  try {
    const stock = await Stock.findById(req.params.id);

    if (!stock) {
      return res.status(404).json({ success: false, message: 'Stock not found' });
    }

    await stock.deleteOne();

    res.json({
      success: true,
      message: 'Stock deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStocks,
  getStockBySymbol,
  createStock,
  updateStock,
  deleteStock
};
