const Portfolio = require('../models/Portfolio');

// @desc    Get user portfolio holdings and valuations
// @route   GET /api/portfolio
// @access  Private
const getPortfolio = async (req, res, next) => {
  try {
    const portfolio = await Portfolio.findOne({ user: req.user.id }).populate('holdings.stock');

    if (!portfolio) {
      return res.status(404).json({ success: false, message: 'Portfolio not found' });
    }

    let totalHoldingsValue = 0;
    let totalCost = 0;

    const holdingsWithValuation = portfolio.holdings.map(holding => {
      const stock = holding.stock;
      if (!stock) {
        return {
          symbol: 'UNKNOWN',
          companyName: 'Delisted Stock',
          quantity: holding.quantity,
          avgBuyPrice: holding.avgBuyPrice,
          currentPrice: 0,
          totalCost: holding.quantity * holding.avgBuyPrice,
          currentValue: 0,
          profitLoss: -(holding.quantity * holding.avgBuyPrice),
          profitLossPercent: -100
        };
      }

      const quantity = holding.quantity;
      const avgBuyPrice = holding.avgBuyPrice;
      const currentPrice = stock.currentPrice;
      const cost = parseFloat((quantity * avgBuyPrice).toFixed(2));
      const value = parseFloat((quantity * currentPrice).toFixed(2));
      const pl = parseFloat((value - cost).toFixed(2));
      const plPercent = cost > 0 ? parseFloat(((pl / cost) * 100).toFixed(2)) : 0;

      totalHoldingsValue += value;
      totalCost += cost;

      return {
        stockId: stock._id,
        symbol: stock.symbol,
        companyName: stock.companyName,
        quantity,
        avgBuyPrice,
        currentPrice,
        dayChange: stock.dayChange,
        dayChangePercent: stock.dayChangePercent,
        totalCost: cost,
        currentValue: value,
        profitLoss: pl,
        profitLossPercent: plPercent
      };
    });

    totalHoldingsValue = parseFloat(totalHoldingsValue.toFixed(2));
    totalCost = parseFloat(totalCost.toFixed(2));
    const cashBalance = parseFloat(portfolio.cashBalance.toFixed(2));
    const totalPortfolioValue = parseFloat((totalHoldingsValue + cashBalance).toFixed(2));
    const totalProfitLoss = parseFloat((totalHoldingsValue - totalCost).toFixed(2));
    const totalProfitLossPercent = totalCost > 0 ? parseFloat(((totalProfitLoss / totalCost) * 100).toFixed(2)) : 0;

    res.json({
      success: true,
      data: {
        holdings: holdingsWithValuation,
        cashBalance,
        totalHoldingsValue,
        totalPortfolioValue,
        totalProfitLoss,
        totalProfitLossPercent
      }
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPortfolio
};
