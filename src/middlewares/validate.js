const { validationResult } = require('express-validator');
const { cleanupUploads } = require('./upload');

// Runs after the express-validator chains and before the controller
module.exports = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  cleanupUploads(req);
  return res.status(400).json({
    message: 'Validation failed',
    errors: result.array().map((e) => ({ field: e.path, message: e.msg })),
  });
};
