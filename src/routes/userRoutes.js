const express = require('express');
const router = express.Router();

const userController = require('../controllers/userController');
const { protect, restrictTo } = require('../middleware/auth');
const {
  updateUserRules,
  paginationRules,
  mongoIdRule,
  validate,
} = require('../middleware/validators');

router.use(protect, restrictTo('admin'));

router.get('/', paginationRules, validate, userController.getAllUsers);

router.get('/:id', mongoIdRule('id'), validate, userController.getUserById);

router.patch(
  '/:id',
  mongoIdRule('id'),
  updateUserRules,
  validate,
  userController.updateUser
);

router.delete('/:id', mongoIdRule('id'), validate, userController.deleteUser);

module.exports = router;
