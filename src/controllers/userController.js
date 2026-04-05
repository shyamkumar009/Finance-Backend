const userService = require('../services/userService');
const catchAsync = require('../utils/catchAsync');
const { sendSuccess, paginationMeta } = require('../utils/response');

const getAllUsers = catchAsync(async (req, res) => {
  const { page = 1, limit = 10, status, role, search } = req.query;
  const { users, total } = await userService.getAllUsers({
    page: +page,
    limit: +limit,
    status,
    role,
    search,
  });

  sendSuccess(
    res,
    200,
    'Users retrieved successfully.',
    { users },
    paginationMeta(total, +page, +limit)
  );
});

const getUserById = catchAsync(async (req, res) => {
  const user = await userService.getUserById(req.params.id);
  sendSuccess(res, 200, 'User retrieved successfully.', { user });
});

const updateUser = catchAsync(async (req, res) => {
  const { name, role, status } = req.body;
  const user = await userService.updateUser(req.params.id, { name, role, status }, req.user);
  sendSuccess(res, 200, 'User updated successfully.', { user });
});

const deleteUser = catchAsync(async (req, res) => {
  await userService.softDeleteUser(req.params.id, req.user);
  sendSuccess(res, 200, 'User deleted successfully.');
});

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
