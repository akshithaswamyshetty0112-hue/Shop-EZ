process.env.NODE_ENV = 'test';
const request = require('supertest');
const app = require('../server');
const dbHelper = require('./dbHelper');
const Stock = require('../models/Stock');

beforeAll(async () => await dbHelper.connect());
afterEach(async () => await dbHelper.clear());
afterAll(async () => await dbHelper.close());

describe('Trading and Portfolio Endpoints', () => {
  let userToken;
  let adminToken;
  let seededStock;

  beforeEach(async () => {
    // Seed a Stock
    seededStock = await Stock.create({
      symbol: 'AAPL',
      companyName: 'Apple Inc.',
      currentPrice: 150.00,
      dayChange: 2.5,
      dayChangePercent: 1.69,
      sector: 'Technology',
      historicalPrices: [
        { date: new Date(Date.now() - 24 * 60 * 60 * 1000), price: 147.50 },
        { date: new Date(), price: 150.00 }
      ]
    });

    // Seed a regular user
    const userRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'John Trade',
        email: 'john@stocktradex.com',
        password: 'password123'
      });
    userToken = userRes.body.token;

    // Seed an admin user
    const adminRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Admin User',
        email: 'admin@stocktradex.com',
        password: 'password123'
      });
    
    // Make Admin User actually an ADMIN in DB
    const User = require('../models/User');
    await User.updateOne({ email: 'admin@stocktradex.com' }, { role: 'ADMIN' });
    adminToken = adminRes.body.token;
  });

  it('should allow buying a stock and updating portfolio under $50k', async () => {
    const buyRes = await request(app)
      .post('/api/trade/buy')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        symbol: 'AAPL',
        quantity: 10
      });

    expect(buyRes.statusCode).toEqual(201);
    expect(buyRes.body.success).toBe(true);
    expect(buyRes.body.data.status).toBe('APPROVED');
    // Spent 10 * 150 = 1500. Cash balance should be 100000 - 1500 = 98500
    expect(buyRes.body.portfolio.cashBalance).toEqual(98500);
    expect(buyRes.body.portfolio.holdings[0].quantity).toEqual(10);
  });

  it('should flag a buy of $50,000 or more as PENDING and escrow cash', async () => {
    const buyRes = await request(app)
      .post('/api/trade/buy')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        symbol: 'AAPL',
        quantity: 400 // 400 * 150 = 60,000 (>= 50,000)
      });

    expect(buyRes.statusCode).toEqual(201);
    expect(buyRes.body.success).toBe(true);
    expect(buyRes.body.data.status).toBe('PENDING');
    // Cash deducted (escrowed)
    expect(buyRes.body.portfolio.cashBalance).toEqual(40000);
    // Holdings should NOT have AAPL yet
    expect(buyRes.body.portfolio.holdings.length).toEqual(0);
  });

  it('should allow admin to approve a pending BUY and update holdings', async () => {
    const buyRes = await request(app)
      .post('/api/trade/buy')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        symbol: 'AAPL',
        quantity: 400
      });

    const txnId = buyRes.body.data._id;

    // Approve as Admin
    const approveRes = await request(app)
      .patch(`/api/admin/transactions/${txnId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'APPROVED' });

    expect(approveRes.statusCode).toEqual(200);
    expect(approveRes.body.success).toBe(true);
    expect(approveRes.body.data.status).toBe('APPROVED');

    // Fetch portfolio to verify holdings
    const portfolioRes = await request(app)
      .get('/api/portfolio')
      .set('Authorization', `Bearer ${userToken}`);

    expect(portfolioRes.body.data.cashBalance).toEqual(40000);
    expect(portfolioRes.body.data.holdings[0].quantity).toEqual(400);
    expect(portfolioRes.body.data.holdings[0].avgBuyPrice).toEqual(150.00);
  });

  it('should allow selling a stock that is owned', async () => {
    // 1. Buy first
    await request(app)
      .post('/api/trade/buy')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        symbol: 'AAPL',
        quantity: 20
      });

    // 2. Sell some
    const sellRes = await request(app)
      .post('/api/trade/sell')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        symbol: 'AAPL',
        quantity: 5
      });

    expect(sellRes.statusCode).toEqual(201);
    expect(sellRes.body.success).toBe(true);
    // Sold 5 * 150 = 750. Cash: 97000 (after buy 20*150=3000) + 750 = 97750
    expect(sellRes.body.portfolio.cashBalance).toEqual(97750);
    expect(sellRes.body.portfolio.holdings[0].quantity).toEqual(15);
  });

  it('should block selling more than user owns', async () => {
    const sellRes = await request(app)
      .post('/api/trade/sell')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        symbol: 'AAPL',
        quantity: 5
      });

    expect(sellRes.statusCode).toEqual(400);
    expect(sellRes.body.success).toBe(false);
  });

  it('should fetch portfolio calculations and P&L correctly', async () => {
    // 1. Buy stock at 150
    await request(app)
      .post('/api/trade/buy')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        symbol: 'AAPL',
        quantity: 10
      });

    // 2. Change stock price in DB to 160
    await Stock.findByIdAndUpdate(seededStock._id, { currentPrice: 160.00 });

    // 3. Fetch portfolio
    const res = await request(app)
      .get('/api/portfolio')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    
    const holding = res.body.data.holdings[0];
    expect(holding.avgBuyPrice).toEqual(150.00);
    expect(holding.currentPrice).toEqual(160.00);
    // profitLoss = (160 - 150) * 10 = 100
    expect(holding.profitLoss).toEqual(100);
    expect(holding.profitLossPercent).toEqual(6.67); // 10 / 150 * 100 = 6.67%
    expect(res.body.data.totalProfitLoss).toEqual(100);
  });
});
