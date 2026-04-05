const express = require('express');
const router = express.Router();

const dashboardController = require('../controllers/dashboardController');
const { protect, restrictTo } = require('../middleware/auth');

router.use(protect, restrictTo('analyst', 'admin'));

router.get('/summary', dashboardController.getSummary);

router.get('/categories', dashboardController.getCategoryTotals);

router.get('/trends', dashboardController.getMonthlyTrends);

router.get('/recent', dashboardController.getRecentActivity);

module.exports = router;
