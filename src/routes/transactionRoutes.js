const express = require('express');
const router = express.Router();

const transactionController = require('../controllers/transactionController');
const { protect, restrictTo } = require('../middleware/auth');
const {
  createTransactionRules,
  updateTransactionRules,
  paginationRules,
  mongoIdRule,
  validate,
} = require('../middleware/validators');

router.use(protect);


router.get(
  '/',
  restrictTo('viewer', 'analyst', 'admin'),
  paginationRules,
  validate,
  transactionController.getAllTransactions
);

router.get(
  '/:id',
  restrictTo('viewer', 'analyst', 'admin'),
  mongoIdRule('id'),
  validate,
  transactionController.getTransactionById
);

router.post(
  '/',
  restrictTo('admin'),
  createTransactionRules,
  validate,
  transactionController.createTransaction
);

router.patch(
  '/:id',
  restrictTo('admin'),
  mongoIdRule('id'),
  updateTransactionRules,
  validate,
  transactionController.updateTransaction
);

router.delete(
  '/:id',
  restrictTo('admin'),
  mongoIdRule('id'),
  validate,
  transactionController.deleteTransaction
);

module.exports = router;
