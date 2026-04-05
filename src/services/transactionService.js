const { Transaction } = require('../models/Transaction');
const AppError = require('../utils/AppError');
const escapeRegex = require('escape-string-regexp');


const ALLOWED_SORT_FIELDS = ['date', 'amount', 'createdAt', 'category', 'type'];

const buildFilter = ({ type, category, startDate, endDate, search }) => {
  const filter = {};

  if (type) filter.type = type;
  if (category) filter.category = category;

  if (startDate || endDate) {
    filter.date = {};
    if (startDate) filter.date.$gte = new Date(startDate);
    if (endDate) filter.date.$lte = new Date(endDate);
  }

  if (search) {
    const escapedSearch = escapeRegex(search);
    filter.notes = { $regex: escapedSearch, $options: 'i' };
  }

  return filter;
};

const getAllTransactions = async ({
  page = 1,
  limit = 10,
  type,
  category,
  startDate,
  endDate,
  search,
  sortBy = 'date',
  order = 'desc',
}) => {
  const filter = buildFilter({ type, category, startDate, endDate, search });
  const skip = (page - 1) * limit;
  const sortOrder = order === 'asc' ? 1 : -1;
  const safeSortBy = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'date';

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .populate('createdBy', 'name email')
      .skip(skip)
      .limit(limit)
      .sort({ [safeSortBy]: sortOrder }),
    Transaction.countDocuments(filter),
  ]);

  return { transactions, total };
};

const getTransactionById = async (id) => {
  const transaction = await Transaction.findById(id).populate('createdBy', 'name email');
  if (!transaction) throw new AppError('Transaction not found.', 404);
  return transaction;
};

const createTransaction = async (data, userId) => {
  const transaction = await Transaction.create({ ...data, createdBy: userId });
  return transaction;
};

const updateTransaction = async (id, data, userId) => {
  const transaction = await Transaction.findById(id);
  if (!transaction) throw new AppError('Transaction not found.', 404);
  if (transaction.createdBy.toString() !== userId.toString()) {
    throw new AppError('You do not have permission to update this transaction.', 403);
  }

  // Only update provided fields
  Object.keys(data).forEach(key => {
    if (data[key] !== undefined) {
      transaction[key] = data[key];
    }
  });

  await transaction.save();
  return transaction;
};

const softDeleteTransaction = async (id, userId) => {
  const transaction = await Transaction.findById(id);
  if (!transaction) throw new AppError('Transaction not found.', 404);
  if (transaction.createdBy.toString() !== userId.toString()) {
    throw new AppError('You do not have permission to delete this transaction.', 403);
  }

  transaction.isDeleted = true;
  transaction.deletedAt = new Date();
  transaction.deletedBy = userId;
  await transaction.save();
};

const getSummary = async ({ startDate, endDate } = {}) => {
  const matchStage = { isDeleted: false };
  if (startDate || endDate) {
    matchStage.date = {};
    if (startDate) matchStage.date.$gte = new Date(startDate);
    if (endDate) matchStage.date.$lte = new Date(endDate);
  }

  const [result] = await Transaction.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalIncome: {
          $sum: { $cond: [{ $eq: ['$type', 'income'] }, '$amount', 0] },
        },
        totalExpenses: {
          $sum: { $cond: [{ $eq: ['$type', 'expense'] }, '$amount', 0] },
        },
        totalRecords: { $sum: 1 },
      },
    },
    {
      $addFields: {
        netBalance: { $subtract: ['$totalIncome', '$totalExpenses'] },
      },
    },
    { $project: { _id: 0 } },
  ]);

  return result || { totalIncome: 0, totalExpenses: 0, netBalance: 0, totalRecords: 0 };
};

const getCategoryTotals = async ({ startDate, endDate, type } = {}) => {
  const matchStage = { isDeleted: false };
  if (type) matchStage.type = type;
  if (startDate || endDate) {
    matchStage.date = {};
    if (startDate) matchStage.date.$gte = new Date(startDate);
    if (endDate) matchStage.date.$lte = new Date(endDate);
  }

  const results = await Transaction.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: { category: '$category', type: '$type' },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { total: -1 } },
    {
      $project: {
        _id: 0,
        category: '$_id.category',
        type: '$_id.type',
        total: 1,
        count: 1,
      },
    },
  ]);

  return results;
};

const getMonthlyTrends = async ({ year } = {}) => {
  const targetYear = year ? parseInt(year) : new Date().getFullYear();

  const results = await Transaction.aggregate([
    {
      $match: {
        isDeleted: false,
        date: {
          $gte: new Date(`${targetYear}-01-01`),
          $lte: new Date(`${targetYear}-12-31T23:59:59.999Z`),
        },
      },
    },
    {
      $group: {
        _id: { month: { $month: '$date' }, type: '$type' },
        total: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
    { $sort: { '_id.month': 1 } },
    {
      $project: {
        _id: 0,
        month: '$_id.month',
        type: '$_id.type',
        total: 1,
        count: 1,
      },
    },
  ]);

  return results;
};

const getRecentActivity = async (limit = 10) => {
  const transactions = await Transaction.find()
    .populate('createdBy', 'name')
    .sort({ createdAt: -1 })
    .limit(limit);
  return transactions;
};

module.exports = {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  softDeleteTransaction,
  getSummary,
  getCategoryTotals,
  getMonthlyTrends,
  getRecentActivity,
};
