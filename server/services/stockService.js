const axios = require('axios');
const Stock = require('../models/Stock');

// Get current price of a stock
const fetchRealTimePrice = async (symbol) => {
  const apiKey = process.env.STOCK_API_KEY;
  const baseUrl = process.env.STOCK_API_BASE_URL || 'https://finnhub.io/api/v1';

  if (!apiKey) {
    // Return null to signify fallback to mock data
    return null;
  }

  try {
    const response = await axios.get(`${baseUrl}/quote`, {
      params: {
        symbol: symbol.toUpperCase(),
        token: apiKey
      }
    });

    if (response.data && response.data.c) {
      return {
        price: response.data.c,
        change: response.data.d || 0,
        changePercent: response.data.dp || 0
      };
    }
    return null;
  } catch (error) {
    console.error(`Finnhub API error for ${symbol}: ${error.message}`);
    return null;
  }
};

// Scheduler to update stock prices in background
let intervalId = null;

const startStockSimulator = () => {
  if (intervalId) return;

  console.log('Starting Stock Market Simulator...');
  intervalId = setInterval(async () => {
    try {
      const stocks = await Stock.find({});
      
      for (const stock of stocks) {
        let price = stock.currentPrice;
        let change = stock.dayChange;
        let changePercent = stock.dayChangePercent;

        // Try fetching real-time price
        const realTimeData = await fetchRealTimePrice(stock.symbol);

        if (realTimeData) {
          price = realTimeData.price;
          change = realTimeData.change;
          changePercent = realTimeData.changePercent;
        } else {
          // Generate a micro-fluctuation between -0.6% and +0.6%
          const pct = (Math.random() * 1.2 - 0.6) / 100;
          const priceDiff = price * pct;
          price = parseFloat((price + priceDiff).toFixed(2));
          
          // Calculate day changes relative to the last historical price (or previous price if empty)
          const referencePrice = stock.historicalPrices.length > 0
            ? stock.historicalPrices[stock.historicalPrices.length - 1].price
            : price;
          
          change = parseFloat((price - referencePrice).toFixed(2));
          changePercent = parseFloat(((change / referencePrice) * 100).toFixed(2));
        }

        // Update in database
        stock.currentPrice = price;
        stock.dayChange = change;
        stock.dayChangePercent = changePercent;
        
        // Optionally append historical price if it's a new calendar day
        // For simplicity, we just keep the last 30 items updated or stable.
        await stock.save();
      }
    } catch (error) {
      console.error('Error in stock simulator execution:', error.message);
    }
  }, 10000); // Executed every 10 seconds
};

const stopStockSimulator = () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    console.log('Stopped Stock Market Simulator.');
  }
};

module.exports = {
  fetchRealTimePrice,
  startStockSimulator,
  stopStockSimulator
};
