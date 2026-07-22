process.env.NODE_ENV = 'test';
const request = require('supertest');
const app = require('../server');
const dbHelper = require('./dbHelper');
const User = require('../models/User');

beforeAll(async () => await dbHelper.connect());
afterEach(async () => await dbHelper.clear());
afterAll(async () => await dbHelper.close());

describe('Auth Endpoints', () => {
  it('should register a new user successfully', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User',
        email: 'test@stocktradex.com',
        password: 'password123'
      });

    expect(res.statusCode).toEqual(201);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('token');
    expect(res.body.user).toHaveProperty('email', 'test@stocktradex.com');

    // Confirm hashed password in DB
    const userInDb = await User.findOne({ email: 'test@stocktradex.com' }).select('+password');
    expect(userInDb).toBeTruthy();
    expect(userInDb.password).not.toBe('password123');
  });

  it('should login a registered user successfully', async () => {
    // Create user first
    await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test User 2',
        email: 'test2@stocktradex.com',
        password: 'password123'
      });

    // Attempt login
    const res = await request(app)
      .post('/api/auth/login')
      .send({
        email: 'test2@stocktradex.com',
        password: 'password123'
      });

    expect(res.statusCode).toEqual(200);
    expect(res.body.success).toBe(true);
    expect(res.body).toHaveProperty('token');
  });

  it('should deny access to profile without token', async () => {
    const res = await request(app)
      .get('/api/auth/me');

    expect(res.statusCode).toEqual(401);
    expect(res.body.success).toBe(false);
  });

  it('should return profile for logged in user', async () => {
    // Register and get token
    const regRes = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'Test Profile',
        email: 'profile@stocktradex.com',
        password: 'password123'
      });

    const token = regRes.body.token;

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(meRes.statusCode).toEqual(200);
    expect(meRes.body.success).toBe(true);
    expect(meRes.body.user.name).toBe('Test Profile');
  });
});
