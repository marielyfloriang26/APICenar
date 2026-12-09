const { body, param, query } = require('express-validator');

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const idParam = (name = 'id') => param(name).isMongoId().withMessage(`${name} must be a valid id`);

// Common listing parameters: page, pageSize, search, sortBy, sortDirection
const listQuery = (sortable = ['createdAt']) => [
  query('page').optional().isInt({ min: 1 }).withMessage('page must be an integer >= 1').toInt(),
  query('pageSize').optional().isInt({ min: 1, max: 100 }).withMessage('pageSize must be between 1 and 100').toInt(),
  query('search').optional().isString().trim(),
  query('sortBy').optional().isIn(sortable).withMessage(`sortBy must be one of: ${sortable.join(', ')}`),
  query('sortDirection').optional().isIn(['asc', 'desc']).withMessage('sortDirection must be asc or desc'),
];

const requiredString = (field, { max = 255 } = {}) =>
  body(field)
    .isString().withMessage(`${field} is required`).bail()
    .trim().notEmpty().withMessage(`${field} is required`).bail()
    .isLength({ max }).withMessage(`${field} must have at most ${max} characters`);

const optionalString = (field, { max = 255 } = {}) =>
  body(field)
    .optional()
    .isString().withMessage(`${field} must be a string`).bail()
    .trim().notEmpty().withMessage(`${field} cannot be empty`).bail()
    .isLength({ max }).withMessage(`${field} must have at most ${max} characters`);

const timeField = (field, optional = false) => {
  const chain = body(field);
  if (optional) chain.optional();
  return chain.matches(TIME_REGEX).withMessage(`${field} must use the HH:mm format (24h)`);
};

// Multer puts the uploaded file in req.file
const fileRequired = (field) =>
  body(field).custom((value, { req }) => {
    if (!req.file) throw new Error(`${field} file is required`);
    return true;
  });

const emailField = (field = 'email', optional = false) => {
  const chain = body(field);
  if (optional) chain.optional();
  return chain.isString().bail().trim().isEmail().withMessage(`${field} must be a valid email`);
};

const userNameField = (optional = false) => {
  const chain = body('userName');
  if (optional) chain.optional();
  return chain
    .isString().withMessage('userName is required').bail()
    .trim().matches(/^[a-zA-Z0-9._-]{3,30}$/)
    .withMessage('userName must have 3-30 characters (letters, numbers, dot, underscore or hyphen)');
};

const phoneField = (optional = false) => {
  const chain = body('phone');
  if (optional) chain.optional();
  return chain.isString().withMessage('phone is required').bail().trim().isLength({ min: 7, max: 20 })
    .withMessage('phone must have between 7 and 20 characters');
};

const passwordFields = [
  body('password')
    .isString().withMessage('password is required').bail()
    .isLength({ min: 8 }).withMessage('password must have at least 8 characters'),
  body('confirmPassword')
    .isString().withMessage('confirmPassword is required').bail()
    .custom((value, { req }) => value === req.body.password).withMessage('password and confirmPassword must match'),
];

module.exports = {
  idParam, listQuery, requiredString, optionalString, timeField, fileRequired,
  emailField, userNameField, phoneField, passwordFields,
};
