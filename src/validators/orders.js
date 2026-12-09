const { body, query } = require('express-validator');
const c = require('./common');

const statusFilter = query('status').optional().isIn(['Pending', 'InProgress', 'Completed'])
  .withMessage('status must be Pending, InProgress or Completed');

exports.create = [
  body('addressId').isMongoId().withMessage('addressId must be a valid id'),
  body('items').isArray({ min: 1 }).withMessage('items must be an array with at least one item'),
  body('items.*.productId').isMongoId().withMessage('productId must be a valid id'),
  body('items.*.quantity').isInt({ min: 1 }).withMessage('quantity must be an integer greater than 0').toInt(),
];

exports.list = [statusFilter, ...c.listQuery(['createdAt', 'total', 'status'])];
exports.detail = [c.idParam('id')];
