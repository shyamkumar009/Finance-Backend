const { User } = require('../models/User');
const AppError = require('../utils/AppError');
const escapeRegex = require('escape-string-regexp');

const getAllUsers = async ({ page = 1, limit = 10, status, role, search }) => {
  const filter = {};
  if (status) filter.status = status;
  if (role) filter.role = role;
  if (search) {
    const escapedSearch = escapeRegex(search);
    filter.$or = [
      { name: { $regex: escapedSearch, $options: 'i' } },
      { email: { $regex: escapedSearch, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  const [users, total] = await Promise.all([
    User.find(filter).skip(skip).limit(limit).sort({ createdAt: -1 }),
    User.countDocuments(filter),
  ]);

  return { users, total };
};

const getUserById = async (id) => {
  const user = await User.findById(id);
  if (!user) throw new AppError('User not found.', 404);
  return user;
};

const updateUser = async (id, updates, requestingUser) => {
  // Prevent admins from editing their own role/status via this route
  if (id === requestingUser.id && (updates.role || updates.status)) {
    throw new AppError('Admins cannot modify their own role or status.', 403);
  }

  const user = await User.findById(id);
  if (!user) throw new AppError('User not found.', 404);

  Object.assign(user, updates);
  await user.save();
  return user;
};

const softDeleteUser = async (id, requestingUser) => {
  if (id === requestingUser.id) {
    throw new AppError('You cannot delete your own account.', 403);
  }

  const user = await User.findById(id);
  if (!user) throw new AppError('User not found.', 404);

  user.isDeleted = true;
  user.deletedAt = new Date();
  user.status = 'inactive';
  await user.save();
};

module.exports = { getAllUsers, getUserById, updateUser, softDeleteUser };
