const sendSuccess = (res, statusCode, message, data = {}, meta = {}) => {
  const response = { status: 'success', message };
  if (Object.keys(data).length) response.data = data;
  if (Object.keys(meta).length) response.meta = meta;
  return res.status(statusCode).json(response);
};

const paginationMeta = (total, page, limit) => ({
  total,
  page,
  limit,
  totalPages: Math.ceil(total / limit),
});

module.exports = { sendSuccess, paginationMeta };
