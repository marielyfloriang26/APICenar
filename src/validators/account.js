const { body } = require('express-validator');

const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;
// NOTE: .if() must be the first element of a chain to gate the validators after it
const isRole = (...roles) => (value, { req }) => roles.includes(req.user.role);

const name = (field) =>
  body(field).if(isRole('Client', 'Delivery')).optional()
    .isString().withMessage(`${field} must be a string`).bail()
    .trim().notEmpty().withMessage(`${field} cannot be empty`).bail()
    .isLength({ max: 60 }).withMessage(`${field} must have at most 60 characters`);

const time = (field) =>
  body(field).if(isRole('Commerce')).optional()
    .matches(TIME_REGEX).withMessage(`${field} must use the HH:mm format (24h)`);

exports.updateMe = [
  name('firstName'),
  name('lastName'),
  body('phone').if(isRole('Client', 'Delivery', 'Commerce')).optional()
    .isString().withMessage('phone must be a string').bail()
    .trim().isLength({ min: 7, max: 20 }).withMessage('phone must have between 7 and 20 characters'),
  body('email').if(isRole('Commerce')).optional()
    .isString().bail().trim().isEmail().withMessage('email must be a valid email'),
  time('openingTime'),
  time('closingTime'),
];
