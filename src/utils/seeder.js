require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { User } = require('../models/User');
const { Transaction } = require('../models/Transaction');
const connectDB = require('../config/database');

const CATEGORIES = [
  'salary', 'freelance', 'investment', 'food', 'transport',
  'utilities', 'healthcare', 'entertainment', 'rent', 'other',
];

const randomCategory = () => CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
const randomAmount = (min, max) => +(Math.random() * (max - min) + min).toFixed(2);
const randomDate = (daysBack) => {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysBack));
  return d;
};

const seed = async () => {
  await connectDB();
  console.log('Seeding database...');

  await User.deleteMany({});
  await Transaction.deleteMany({});

  const password = await bcrypt.hash('password123', 12);

  const users = await User.insertMany([
    { name: 'Admin User', email: 'admin@finance.com', password, role: 'admin', status: 'active' },
    { name: 'Analyst User', email: 'analyst@finance.com', password, role: 'analyst', status: 'active' },
    { name: 'Viewer User', email: 'viewer@finance.com', password, role: 'viewer', status: 'active' },
  ]);

  const adminId = users[0]._id;

  const transactions = [];
  for (let i = 0; i < 60; i++) {
    const type = Math.random() > 0.4 ? 'expense' : 'income';
    transactions.push({
      amount: type === 'income' ? randomAmount(500, 5000) : randomAmount(10, 800),
      type,
      category: randomCategory(),
      date: randomDate(180),
      notes: `Auto-generated ${type} record #${i + 1}`,
      createdBy: adminId,
    });
  }

  await Transaction.insertMany(transactions);

  console.log('✅ Seeded successfully!');
  console.log('\nDemo credentials:');
  console.log('  Admin   → admin@finance.com   / password123');
  console.log('  Analyst → analyst@finance.com / password123');
  console.log('  Viewer  → viewer@finance.com  / password123');

  await mongoose.disconnect();
};

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
