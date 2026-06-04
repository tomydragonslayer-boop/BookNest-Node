const sendSuccess = (res, statusCode, message, data = null) => {
  const response = {
    success: true,
    message
  };

  if (data !== null) {
    response.data = data;
  }

  return res.status(statusCode).json(response);
};

const sendPaginatedSuccess = (res, statusCode, message, data, pagination) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
    pagination
  });
};

const sendError = (res, statusCode, message, errors = []) => {
  const response = {
    success: false,
    message,
    errors
  };

  return res.status(statusCode).json(response);
};

module.exports = {
  sendSuccess,
  sendPaginatedSuccess,
  sendError
};
