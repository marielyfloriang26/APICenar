const { body } = require('express-validator');
const c = require('./common');

const baseUser = [
  c.requiredString('firstName', { max: 60 }),
  c.requiredString('lastName', { max: 60 }),
  c.userNameField(),
  c.emailField(),
  ...c.passwordFields,
  c.phoneField(),
  c.fileRequired('profileImage'),
];

exports.registerClient = baseUser;
exports.registerDelivery = baseUser;

exports.registerCommerce = [
  c.userNameField(),
  c.emailField(),
  ...c.passwordFields,
  c.requiredString('name', { max: 100 }),
  body('description').optional().isString().trim().isLength({ max: 500 }),
  c.phoneField(),
  c.timeField('openingTime'),
  c.timeField('closingTime'),
  body('commerceTypeId').isMongoId().withMessage('commerceTypeId must be a valid id'),
  c.fileRequired('logo'),
];

exports.login = [
  c.requiredString('userNameOrEmail'),
  body('password').isString().withMessage('password is required').bail().notEmpty().withMessage('password is required'),
];

exports.confirmEmail = [c.requiredString('token', { max: 200 })];

exports.forgotPassword = [c.requiredString('userNameOrEmail')];

exports.resetPassword = [c.requiredString('token', { max: 200 }), ...c.passwordFields];
