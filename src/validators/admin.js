const { body, query } = require('express-validator');
const c = require('./common');

const isActiveFilter = query('isActive').optional().isBoolean().withMessage('isActive must be true or false');

exports.listClients = [isActiveFilter, ...c.listQuery(['firstName', 'lastName', 'userName', 'email', 'createdAt'])];
exports.listDeliveries = exports.listClients;
exports.listAdmins = exports.listClients;
exports.listCommerces = [
  isActiveFilter,
  query('commerceTypeId').optional().isMongoId().withMessage('commerceTypeId must be a valid id'),
  ...c.listQuery(['name', 'email', 'openingTime', 'closingTime', 'createdAt']),
];

exports.createAdmin = [
  c.requiredString('firstName', { max: 60 }),
  c.requiredString('lastName', { max: 60 }),
  c.userNameField(),
  c.emailField(),
  ...c.passwordFields,
  c.phoneField(),
];

exports.updateAdmin = [
  c.idParam('id'),
  c.optionalString('firstName', { max: 60 }),
  c.optionalString('lastName', { max: 60 }),
  c.userNameField(true),
  c.emailField('email', true),
  c.phoneField(true),
];

exports.updateStatus = [
  c.idParam('id'),
  body('isActive').isBoolean({ strict: true }).withMessage('isActive must be a boolean'),
];
