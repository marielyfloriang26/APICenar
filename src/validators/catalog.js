const { query } = require('express-validator');
const c = require('./common');

exports.listCommerceTypes = c.listQuery(['name', 'createdAt']);

exports.listCommerces = [
  query('commerceTypeId').isMongoId().withMessage('commerceTypeId is required and must be a valid id'),
  ...c.listQuery(['name', 'createdAt']),
];

exports.catalog = [c.idParam('commerceId')];
