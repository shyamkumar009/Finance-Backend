const transactionService = require('../services/transactionService');
const catchAsync = require('../utils/catchAsync');
const { sendSuccess, paginationMeta } = require('../utils/response');

const getAllTransactions = catchAsync(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    type,
    category,
    startDate,
    endDate,
    search,
    sortBy,
    order,
  } = req.query;

  const { transactions, total } = await transactionService.getAllTransactions({
    page: +page,
    limit: +limit,
    type,
    category,
    startDate,
    endDate,
    search,
    sortBy,
    order,
  });

  sendSuccess(
    res,
    200,
    'Transactions retrieved successfully.',
    { transactions },
    paginationMeta(total, +page, +limit)
  );
});

const getTransactionById = catchAsync(async (req, res) => {
  const transaction = await transactionService.getTransactionById(req.params.id);
  sendSuccess(res, 200, 'Transaction retrieved successfully.', { transaction });
});

const createTransaction = catchAsync(async (req, res) => {
  const { amount, type, category, date, notes } = req.body;
  const transaction = await transactionService.createTransaction(
    { amount, type, category, date, notes },
    req.user._id
  );
  sendSuccess(res, 201, 'Transaction created successfully.', { transaction });
});

const updateTransaction = catchAsync(async (req, res) => {
  const { amount, type, category, date, notes } = req.body;
  const transaction = await transactionService.updateTransaction(
    req.params.id,
    { amount, type, category, date, notes },
    req.user._id
  );
  sendSuccess(res, 200, 'Transaction updated successfully.', { transaction });
});

const deleteTransaction = catchAsync(async (req, res) => {
  await transactionService.softDeleteTransaction(req.params.id, req.user._id);
  sendSuccess(res, 200, 'Transaction deleted successfully.');
});

module.exports = {
  getAllTransactions,
  getTransactionById,
  createTransaction,
  updateTransaction,
  deleteTransaction,
};
