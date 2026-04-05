const authService = require('../services/authService');
const catchAsync = require('../utils/catchAsync');
const { sendSuccess } = require('../utils/response');

const register = catchAsync(async (req, res) => {
  const { name, email, password, role } = req.body;
  const { user, token } = await authService.register({ name, email, password, role });

  sendSuccess(res, 201, 'Account created successfully.', { user, token });
});

const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  const { user, token } = await authService.login({ email, password });

  sendSuccess(res, 200, 'Logged in successfully.', { user, token });
});

const getMe = catchAsync(async (req, res) => {
  sendSuccess(res, 200, 'Profile retrieved.', { user: req.user });
});

module.exports = { register, login, getMe };
