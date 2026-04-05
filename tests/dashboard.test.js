const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const { User } = require('../src/models/User');
const { Transaction } = require('../src/models/Transaction');

let adminToken, analystToken, viewerToken;

const createUser = async (role) => {
  const res = await request(app).post('/api/auth/register').send({
    name: `${role} user`,
    email: `${role}_dash@test.com`,
    password: 'password123',
    role,
  });
  return res.body.data.token;
};

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/finance_test');
  await User.deleteMany({});
  await Transaction.deleteMany({});

  adminToken = await createUser('admin');
  analystToken = await createUser('analyst');
  viewerToken = await createUser('viewer');

  const transactions = [
    { amount: 5000, type: 'income', category: 'salary', date: new Date() },
    { amount: 200, type: 'expense', category: 'food', date: new Date() },
    { amount: 100, type: 'expense', category: 'transport', date: new Date() },
  ];

  const adminUser = await User.findOne({ email: 'admin_dash@test.com' });
  await Transaction.insertMany(transactions.map((t) => ({ ...t, createdBy: adminUser._id })));
});

afterAll(async () => {
  await User.deleteMany({});
  await Transaction.deleteMany({});
  await mongoose.connection.close();
});

describe('Dashboard Routes', () => {
  describe('GET /api/dashboard/summary', () => {
    it('admin can access summary', async () => {
      const res = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.data.summary).toHaveProperty('totalIncome');
      expect(res.body.data.summary).toHaveProperty('totalExpenses');
      expect(res.body.data.summary).toHaveProperty('netBalance');
      expect(res.body.data.summary.totalIncome).toBe(5000);
      expect(res.body.data.summary.totalExpenses).toBe(300);
    });

    it('analyst can access summary', async () => {
      const res = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.statusCode).toBe(200);
    });

    it('viewer cannot access summary', async () => {
      const res = await request(app)
        .get('/api/dashboard/summary')
        .set('Authorization', `Bearer ${viewerToken}`);
      expect(res.statusCode).toBe(403);
    });
  });

  describe('GET /api/dashboard/categories', () => {
    it('returns category breakdown', async () => {
      const res = await request(app)
        .get('/api/dashboard/categories')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data.categories)).toBe(true);
    });

    it('supports type filter', async () => {
      const res = await request(app)
        .get('/api/dashboard/categories?type=expense')
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.statusCode).toBe(200);
      res.body.data.categories.forEach((c) => expect(c.type).toBe('expense'));
    });
  });

  describe('GET /api/dashboard/trends', () => {
    it('returns monthly trend data', async () => {
      const res = await request(app)
        .get('/api/dashboard/trends')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data.trends)).toBe(true);
    });
  });

  describe('GET /api/dashboard/recent', () => {
    it('returns recent activity', async () => {
      const res = await request(app)
        .get('/api/dashboard/recent')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data.activity)).toBe(true);
    });
  });
});
