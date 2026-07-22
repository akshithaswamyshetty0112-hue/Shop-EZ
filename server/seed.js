require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Stock = require('./models/Stock');
const Portfolio = require('./models/Portfolio');
const Transaction = require('./models/Transaction');

// Define Stock seeds
const stockTemplates = [
  { symbol: 'AAPL', companyName: 'Apple Inc.', basePrice: 175.50, sector: 'Technology' },
  { symbol: 'MSFT', companyName: 'Microsoft Corporation', basePrice: 420.20, sector: 'Technology' },
  { symbol: 'GOOGL', companyName: 'Alphabet Inc.', basePrice: 165.80, sector: 'Technology' },
  { symbol: 'AMZN', companyName: 'Amazon.com, Inc.', basePrice: 180.40, sector: 'Consumer Cyclical' },
  { symbol: 'TSLA', companyName: 'Tesla, Inc.', basePrice: 170.60, sector: 'Consumer Cyclical' },
  { symbol: 'META', companyName: 'Meta Platforms, Inc.', basePrice: 475.10, sector: 'Communication Services' },
  { symbol: 'NVDA', companyName: 'NVIDIA Corporation', basePrice: 850.30, sector: 'Technology' },
  { symbol: 'NFLX', companyName: 'Netflix, Inc.', basePrice: 610.50, sector: 'Communication Services' },
  { symbol: 'AMD', companyName: 'Advanced Micro Devices, Inc.', basePrice: 160.20, sector: 'Technology' },
  { symbol: 'INTC', companyName: 'Intel Corporation', basePrice: 35.40, sector: 'Technology' },
  { symbol: 'BABA', companyName: 'Alibaba Group Holding Limited', basePrice: 72.80, sector: 'Consumer Cyclical' },
  { symbol: 'JPM', companyName: 'JPMorgan Chase & Co.', basePrice: 195.30, sector: 'Financial Services' },
  { symbol: 'V', companyName: 'Visa Inc.', basePrice: 275.60, sector: 'Financial Services' },
  { symbol: 'DIS', companyName: 'The Walt Disney Company', basePrice: 112.50, sector: 'Communication Services' },
  { symbol: 'WMT', companyName: 'Walmart Inc.', basePrice: 60.10, sector: 'Consumer Defensive' }
];

// Helper to generate 30 days of historical prices
const generateHistory = (basePrice) => {
  const history = [];
  let currentPrice = basePrice;
  const now = new Date();

  for (let i = 30; i >= 0; i--) {
    const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    // Introduce fluctuation -3% to +3%
    const change = (Math.random() * 6 - 3) / 100;
    currentPrice = parseFloat((currentPrice * (1 + change)).toFixed(2));
    history.push({ date, price: currentPrice });
  }

  return { history, finalPrice: currentPrice };
};

const seedDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/stocktradex');
    console.log('Connected to MongoDB for seeding...');

    // Clear existing data
    await User.deleteMany({});
    await Stock.deleteMany({});
    await Portfolio.deleteMany({});
    await Transaction.deleteMany({});
    console.log('Cleared existing database records.');

    // Seed Stocks
    const seededStocks = [];
    for (const temp of stockTemplates) {
      const { history, finalPrice } = generateHistory(temp.basePrice);
      const referencePrice = history.length > 1 ? history[history.length - 2].price : finalPrice;
      const dayChange = parseFloat((finalPrice - referencePrice).toFixed(2));
      const dayChangePercent = parseFloat(((dayChange / referencePrice) * 100).toFixed(2));

      const stock = await Stock.create({
        symbol: temp.symbol,
        companyName: temp.companyName,
        currentPrice: finalPrice,
        dayChange,
        dayChangePercent,
        sector: temp.sector,
        historicalPrices: history
      });
      seededStocks.push(stock);
    }
    console.log(`Seeded ${seededStocks.length} Stocks.`);

    // Seed Admin
    const admin = await User.create({
      name: 'Admin Strator',
      email: 'admin@stocktradex.com',
      password: 'admin123', // encrypted by hook
      role: 'ADMIN',
      balance: 100000
    });

    await Portfolio.create({
      user: admin._id,
      cashBalance: admin.balance,
      holdings: []
    });

    // Seed regular users
    const user1 = await User.create({
      name: 'John Doe',
      email: 'user1@stocktradex.com',
      password: 'user123',
      role: 'USER',
      balance: 100000
    });

    // Give user1 some initial holdings
    const portfolio1 = await Portfolio.create({
      user: user1._id,
      cashBalance: 85000, // bought some AAPL & MSFT
      holdings: [
        {
          stock: seededStocks[0]._id, // AAPL
          quantity: 50,
          avgBuyPrice: seededStocks[0].currentPrice
        },
        {
          stock: seededStocks[1]._id, // MSFT
          quantity: 15,
          avgBuyPrice: seededStocks[1].currentPrice
        }
      ]
    });
    user1.balance = portfolio1.cashBalance;
    await user1.save();

    // Create some initial transactions for User 1
    await Transaction.create([
      {
        user: user1._id,
        stock: seededStocks[0]._id,
        type: 'BUY',
        quantity: 50,
        pricePerUnit: seededStocks[0].currentPrice,
        totalAmount: 50 * seededStocks[0].currentPrice,
        status: 'APPROVED',
        timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
      },
      {
        user: user1._id,
        stock: seededStocks[1]._id,
        type: 'BUY',
        quantity: 15,
        pricePerUnit: seededStocks[1].currentPrice,
        totalAmount: 15 * seededStocks[1].currentPrice,
        status: 'APPROVED',
        timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000)
      }
    ]);

    const user2 = await User.create({
      name: 'Jane Smith',
      email: 'user2@stocktradex.com',
      password: 'user234',
      role: 'USER',
      balance: 100000
    });

    await Portfolio.create({
      user: user2._id,
      cashBalance: user2.balance,
      holdings: []
    });

    console.log('Seeded Users:');
    console.log(`- Admin: admin@stocktradex.com / admin123`);
    console.log(`- User 1: user1@stocktradex.com / user123 (Owns AAPL & MSFT holdings)`);
    console.log(`- User 2: user2@stocktradex.com / user234 (Empty portfolio)`);

    mongoose.connection.close();
    console.log('Seeding script completed successfully.');
  } catch (error) {
    console.error('Seeding error:', error.message);
    process.exit(1);
  }
};

seedDatabase();
