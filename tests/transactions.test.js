const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../src/app');
const { User } = require('../src/models/User');
const { Transaction } = require('../src/models/Transaction');

let adminToken, analystToken, viewerToken;
let transactionId;

const createUser = async (role) => {
  const res = await request(app).post('/api/auth/register').send({
    name: `${role} user`,
    email: `${role}@test.com`,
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
});

afterAll(async () => {
  await User.deleteMany({});
  await Transaction.deleteMany({});
  await mongoose.connection.close();
});

describe('Transaction Routes', () => {
  const validTransaction = {
    amount: 1500,
    type: 'income',
    category: 'salary',
    date: '2024-03-01',
    notes: 'Monthly salary',
  };

  describe('POST /api/transactions', () => {
    it('admin can create a transaction', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validTransaction);
      expect(res.statusCode).toBe(201);
      expect(res.body.data.transaction.amount).toBe(1500);
      transactionId = res.body.data.transaction._id;
    });

    it('analyst cannot create a transaction', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${analystToken}`)
        .send(validTransaction);
      expect(res.statusCode).toBe(403);
    });

    it('viewer cannot create a transaction', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${viewerToken}`)
        .send(validTransaction);
      expect(res.statusCode).toBe(403);
    });

    it('should reject negative amount', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validTransaction, amount: -100 });
      expect(res.statusCode).toBe(400);
    });

    it('should reject invalid type', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validTransaction, type: 'transfer' });
      expect(res.statusCode).toBe(400);
    });

    it('should reject invalid category', async () => {
      const res = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ...validTransaction, category: 'gambling' });
      expect(res.statusCode).toBe(400);
    });
  });

  describe('GET /api/transactions', () => {
    it('admin can list transactions', async () => {
      const res = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.data).toHaveProperty('transactions');
      expect(res.body).toHaveProperty('meta');
    });

    it('analyst can list transactions', async () => {
      const res = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${analystToken}`);
      expect(res.statusCode).toBe(200);
    });

    it('viewer can list transactions', async () => {
      const res = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${viewerToken}`);
      expect(res.statusCode).toBe(200);
    });

    it('unauthenticated request is rejected', async () => {
      const res = await request(app).get('/api/transactions');
      expect(res.statusCode).toBe(401);
    });

    it('supports type filter', async () => {
      const res = await request(app)
        .get('/api/transactions?type=income')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(200);
      res.body.data.transactions.forEach((t) => expect(t.type).toBe('income'));
    });
  });

  describe('PATCH /api/transactions/:id', () => {
    it('admin can update a transaction', async () => {
      const res = await request(app)
        .patch(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 2000 });
      expect(res.statusCode).toBe(200);
      expect(res.body.data.transaction.amount).toBe(2000);
    });

    it('analyst cannot update a transaction', async () => {
      const res = await request(app)
        .patch(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${analystToken}`)
        .send({ amount: 999 });
      expect(res.statusCode).toBe(403);
    });

    it('returns 404 for non-existent transaction', async () => {
      const fakeId = new mongoose.Types.ObjectId();
      const res = await request(app)
        .patch(`/api/transactions/${fakeId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ amount: 100 });
      expect(res.statusCode).toBe(404);
    });
  });

  describe('DELETE /api/transactions/:id', () => {
    it('admin can soft-delete a transaction', async () => {
      const res = await request(app)
        .delete(`/api/transactions/${transactionId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(res.statusCode).toBe(200);
    });

    it('deleted transaction no longer appears in list', async () => {
      const res = await request(app)
        .get('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`);
      const ids = res.body.data.transactions.map((t) => t._id);
      expect(ids).not.toContain(transactionId);
    });

    it('viewer cannot delete a transaction', async () => {
      const createRes = await request(app)
        .post('/api/transactions')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(validTransaction);
      const newId = createRes.body.data.transaction._id;

      const res = await request(app)
        .delete(`/api/transactions/${newId}`)
        .set('Authorization', `Bearer ${viewerToken}`);
      expect(res.statusCode).toBe(403);
    });
  });
});
