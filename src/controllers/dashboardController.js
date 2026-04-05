const transactionService = require('../services/transactionService');
const catchAsync = require('../utils/catchAsync');
const { sendSuccess } = require('../utils/response');

const getSummary = catchAsync(async (req, res) => {
  const { startDate, endDate } = req.query;
  const summary = await transactionService.getSummary({ startDate, endDate });
  sendSuccess(res, 200, 'Summary retrieved successfully.', { summary });
});

const getCategoryTotals = catchAsync(async (req, res) => {
  const { startDate, endDate, type } = req.query;
  const categories = await transactionService.getCategoryTotals({ startDate, endDate, type });
  sendSuccess(res, 200, 'Category totals retrieved successfully.', { categories });
});

const getMonthlyTrends = catchAsync(async (req, res) => {
  const { year } = req.query;
  const trends = await transactionService.getMonthlyTrends({ year });
  sendSuccess(res, 200, 'Monthly trends retrieved successfully.', { trends });
});

const getRecentActivity = catchAsync(async (req, res) => {
  const { limit = 10 } = req.query;
  const activity = await transactionService.getRecentActivity(+limit);
  sendSuccess(res, 200, 'Recent activity retrieved successfully.', { activity });
});

module.exports = { getSummary, getCategoryTotals, getMonthlyTrends, getRecentActivity };
