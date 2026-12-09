const { body } = require('express-validator');
const c = require('./common');

exports.list = c.listQuery(['name', 'createdAt']);
exports.add = [body('commerceId').isMongoId().withMessage('commerceId must be a valid id')];
exports.remove = [c.idParam('commerceId')];
